import { getAdminClient, jsonResponse } from './_lib/supabase.mjs';
import { getAdminNotificationEmail, sendTransactionalEmail } from './_lib/email.mjs';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  try {
    const { name, email, subject, message } = JSON.parse(event.body || '{}');
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      return jsonResponse(400, { error: 'Name, email, and message are required.' });
    }

    const supabase = getAdminClient();
    const adminEmail = await getAdminNotificationEmail(supabase);

    const result = await sendTransactionalEmail({
      to: adminEmail,
      replyTo: email.trim(),
      subject: `[Contact Form] ${subject?.trim() || 'Commission Inquiry'} — from ${name.trim()}`,
      text: `From: ${name.trim()} <${email.trim()}>\nSubject: ${subject?.trim() || 'General'}\n\n${message.trim()}`,
    });

    return jsonResponse(200, { ok: true, delivery: result.mode });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Unable to send message.' });
  }
}
