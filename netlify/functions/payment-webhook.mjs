import { getAdminClient, jsonResponse } from './_lib/supabase.mjs';
import { getPaymentProvider } from './_lib/payments.mjs';
import { getAdminNotificationEmail, sendTransactionalEmail } from './_lib/email.mjs';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return jsonResponse(503, { error: 'Supabase service credentials not configured.' });
  }

  try {
    const payload = JSON.parse(event.body || '{}');
    const providerAdapter = getPaymentProvider(payload.provider || 'paypal');
    const verified = await providerAdapter.verifyWebhook({ event, payload });

    if (!verified.verified) {
      return jsonResponse(401, { error: 'Webhook verification failed.' });
    }

    const query = supabase.from('payments').select('*');
    const { data: payment, error: findErr } = verified.paymentId
      ? await query.eq('id', verified.paymentId).single()
      : await query.eq('provider_ref', verified.providerRef).single();

    if (findErr || !payment) {
      return jsonResponse(404, { error: 'Payment record not found.' });
    }

    // Idempotency guard: if already in terminal state matching outcome, return 200 without re-applying
    if (payment.status === 'paid' && verified.outcome === 'paid') {
      return jsonResponse(200, { ok: true, idempotent: true, payment });
    }

    const { error: updPayErr } = await supabase
      .from('payments')
      .update({
        status: verified.outcome,
        raw_event: verified.raw,
      })
      .eq('id', payment.id);

    if (updPayErr) {
      return jsonResponse(500, { error: updPayErr.message });
    }

    const { data: order } = await supabase
      .from('orders')
      .select('*, profiles:buyer_id(email, display_name), products:product_id(title)')
      .eq('id', payment.order_id)
      .single();

    if (!order) {
      return jsonResponse(404, { error: 'Order not found for payment.' });
    }

    if (verified.outcome === 'paid') {
      const nextStatus = payment.kind === 'deposit' ? 'deposit_paid' : 'completed';
      if (order.status !== nextStatus) {
        await supabase
          .from('orders')
          .update({ status: nextStatus, expires_at: null })
          .eq('id', order.id);

        await supabase.from('order_events').insert({
          order_id: order.id,
          from_status: order.status,
          to_status: nextStatus,
          actor_id: null,
          note:
            payment.kind === 'deposit'
              ? `Deposit confirmed via ${payment.provider.toUpperCase()} (${payment.provider_ref}).`
              : `Final balance confirmed via ${payment.provider.toUpperCase()} (${payment.provider_ref}); final files unlocked.`,
        });
      }

      const buyerEmail = order.profiles?.email;
      const adminEmail = await getAdminNotificationEmail(supabase);
      const tierTitle = order.products?.title || 'Commission';

      if (buyerEmail) {
        await sendTransactionalEmail({
          to: buyerEmail,
          subject:
            payment.kind === 'deposit'
              ? `Deposit Received for ${order.order_number} (${tierTitle})`
              : `Balance Confirmed & Final Files Ready — ${order.order_number}`,
          text:
            payment.kind === 'deposit'
              ? `Hi ${order.profiles?.display_name || 'there'},\n\nWe received your deposit of ${payment.currency} ${payment.amount} for ${order.order_number} (${tierTitle}). The artist will review your brief shortly.`
              : `Hi ${order.profiles?.display_name || 'there'},\n\nYour balance payment of ${payment.currency} ${payment.amount} for ${order.order_number} is confirmed! Your final files are now unlocked on your order page.`,
        }).catch(() => {});
      }

      if (payment.kind === 'deposit') {
        await sendTransactionalEmail({
          to: adminEmail,
          subject: `[New Paid Deposit] ${order.order_number} — ${tierTitle}`,
          text: `Order ${order.order_number} has a confirmed deposit of ${payment.currency} ${payment.amount} via ${payment.provider}. Review and accept in /admin.`,
        }).catch(() => {});
      }
    }

    return jsonResponse(200, { ok: true, outcome: verified.outcome, orderId: order.id });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Webhook processing error.' });
  }
}
