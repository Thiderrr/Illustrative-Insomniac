import { getAdminClient, jsonResponse, requireAdminUser } from './_lib/supabase.mjs';
import { sendTransactionalEmail } from './_lib/email.mjs';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  const supabase = getAdminClient();
  if (!supabase) {
    return jsonResponse(503, { error: 'Supabase service credentials not configured.' });
  }

  const auth = await requireAdminUser(event, supabase);
  if (auth.error) return auth.error;

  try {
    const { type, orderId, waitlistEntryId, note } = JSON.parse(event.body || '{}');

    if (type === 'waitlist_notified' && waitlistEntryId) {
      const { data: entry } = await supabase
        .from('waitlist_entries')
        .select('*, profiles:user_id(email, display_name), products:product_id(title, slug)')
        .eq('id', waitlistEntryId)
        .single();

      if (entry?.profiles?.email) {
        const siteUrl = process.env.VITE_SITE_URL || 'http://localhost:5173';
        const claimUrl = `${siteUrl}/product/${entry.products?.slug || ''}`;
        await sendTransactionalEmail({
          to: entry.profiles.email,
          subject: 'A commission slot just opened for you — Illustrative Insomniac',
          text: `Hi ${entry.profiles.display_name || 'there'},\n\nA commission slot is now held for you for 24 hours (${entry.products?.title || 'Commission'}). Claim your slot here: ${claimUrl}`,
        });
      }
      return jsonResponse(200, { ok: true });
    }

    if (orderId) {
      const { data: order } = await supabase
        .from('orders')
        .select('*, profiles:buyer_id(email, display_name), products:product_id(title)')
        .eq('id', orderId)
        .single();

      if (order?.profiles?.email) {
        const subjectMap = {
          preview_ready: `Watermarked preview ready for ${order.order_number}`,
          balance_requested: `Balance payment requested for ${order.order_number}`,
          order_cancelled: `Order ${order.order_number} cancelled`,
          order_refunded: `Order ${order.order_number} refunded`,
        };
        await sendTransactionalEmail({
          to: order.profiles.email,
          subject: subjectMap[type] || `Order update for ${order.order_number}`,
          text: `Hi ${order.profiles.display_name || 'there'},\n\nStatus update for ${order.order_number} (${order.products?.title || 'Commission'}): ${order.status}.\n${note ? `\nNote from artist: ${note}` : ''}`,
        });
      }
    }

    return jsonResponse(200, { ok: true });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Notification failed.' });
  }
}
