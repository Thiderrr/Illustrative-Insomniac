export async function getAdminNotificationEmail(supabase) {
  if (supabase) {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'admin_notification_email')
      .maybeSingle();
    if (data?.value && typeof data.value === 'string') {
      return data.value;
    }
  }
  return process.env.ADMIN_NOTIFICATION_EMAIL || 'fol109238@gmail.com';
}

export async function sendTransactionalEmail({ to, subject, html, text, replyTo }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || 'Illustrative Insomniac <noreply@illustrative-insomniac.example>';

  if (!apiKey) {
    console.log('[Email Demo Log]', { to, subject, replyTo, text });
    return { delivered: false, mode: 'demo_log', to, subject };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
      reply_to: replyTo,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Email provider error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return { delivered: true, mode: 'resend', id: data.id };
}
