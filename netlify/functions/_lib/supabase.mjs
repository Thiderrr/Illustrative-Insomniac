import { createClient } from '@supabase/supabase-js';

export function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return null;
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

export async function requireAuthUser(event, supabase) {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { error: jsonResponse(401, { error: 'Missing Authorization bearer token.' }) };
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) {
    return { error: jsonResponse(401, { error: 'Invalid or expired session.' }) };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .single();

  if (!profile || !profile.is_active) {
    return { error: jsonResponse(403, { error: 'Account is inactive or missing profile.' }) };
  }

  return { user: userData.user, profile };
}

export async function requireAdminUser(event, supabase) {
  const auth = await requireAuthUser(event, supabase);
  if (auth.error) return auth;
  if (auth.profile.role !== 'admin') {
    return { error: jsonResponse(403, { error: 'Admin privileges required.' }) };
  }
  return auth;
}
