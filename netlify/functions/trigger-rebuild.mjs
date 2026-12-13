import { getAdminClient, jsonResponse, requireAdminUser } from './_lib/supabase.mjs';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  const supabase = getAdminClient();
  if (supabase) {
    const auth = await requireAdminUser(event, supabase);
    if (auth.error) return auth.error;
  }

  const hookUrl = process.env.NETLIFY_BUILD_HOOK_URL;
  if (!hookUrl) {
    return jsonResponse(200, { ok: true, skipped: true, reason: 'NETLIFY_BUILD_HOOK_URL not configured.' });
  }

  try {
    const res = await fetch(hookUrl, { method: 'POST' });
    if (!res.ok) {
      return jsonResponse(502, { error: `Build hook returned ${res.status}` });
    }
    return jsonResponse(200, { ok: true, triggered: true });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Failed to trigger build hook.' });
  }
}
