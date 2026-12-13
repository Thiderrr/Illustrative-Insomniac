import { getAdminClient, jsonResponse, requireAuthUser } from './_lib/supabase.mjs';
import { getPaymentProvider } from './_lib/payments.mjs';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return jsonResponse(503, { error: 'Supabase service credentials not configured.' });
  }

  const auth = await requireAuthUser(event, supabase);
  if (auth.error) return auth.error;

  try {
    const body = JSON.parse(event.body || '{}');
    const { orderId, kind, provider } = body;

    if (!orderId || !['deposit', 'balance'].includes(kind) || !['paypal', 'gcash'].includes(provider)) {
      return jsonResponse(400, { error: 'Invalid payment session request.' });
    }

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderErr || !order) {
      return jsonResponse(404, { error: 'Order not found.' });
    }

    if (order.buyer_id !== auth.user.id && auth.profile.role !== 'admin') {
      return jsonResponse(403, { error: 'You do not own this order.' });
    }

    if (kind === 'deposit' && order.status !== 'pending_deposit') {
      return jsonResponse(400, { error: 'Order is not awaiting deposit payment.' });
    }
    if (kind === 'balance' && order.status !== 'balance_due') {
      return jsonResponse(400, { error: 'Order is not awaiting balance payment.' });
    }

    if (provider === 'gcash' && order.currency !== 'PHP') {
      return jsonResponse(400, { error: 'GCash is only available for PHP orders.' });
    }

    const amount = kind === 'deposit' ? Number(order.deposit_amount) : Number(order.balance_amount);
    const origin = event.headers?.origin || process.env.VITE_SITE_URL || 'http://localhost:5173';

    const providerAdapter = getPaymentProvider(provider);
    const tempRef = `PENDING-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    const { data: paymentRow, error: payInsertErr } = await supabase
      .from('payments')
      .insert({
        order_id: order.id,
        kind,
        provider,
        provider_ref: tempRef,
        amount,
        currency: order.currency,
        status: 'pending',
        raw_event: { initiated_by: auth.user.id },
      })
      .select()
      .single();

    if (payInsertErr) {
      return jsonResponse(500, { error: payInsertErr.message });
    }

    const session = await providerAdapter.createSession({
      paymentId: paymentRow.id,
      order,
      kind,
      provider,
      amount,
      currency: order.currency,
      origin,
    });

    await supabase
      .from('payments')
      .update({ provider_ref: session.providerRef, raw_event: session.raw })
      .eq('id', paymentRow.id);

    return jsonResponse(200, {
      paymentId: paymentRow.id,
      providerRef: session.providerRef,
      checkoutUrl: session.checkoutUrl,
      amount,
      currency: order.currency,
    });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Failed to create payment session.' });
  }
}
