import { createClient } from '@supabase/supabase-js';

const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const email = process.env.ADMIN_LOGIN_EMAIL || 'artist@illustrative-insomniac.demo';
const password = process.env.ADMIN_LOGIN_PASSWORD || 'InsomniacAdmin!2026';
const displayName = process.env.ADMIN_DISPLAY_NAME || 'Illustrative Insomniac (Artist)';

if (!rawUrl || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
  process.exit(1);
}

const url = new URL(rawUrl).origin;

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function run() {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let user = listData.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (error) throw error;
    user = data.user;
    console.log(`Created auth user: ${email}`);
  } else {
    const { error } = await supabase.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
    });
    if (error) throw error;
    console.log(`Updated password for existing auth user: ${email}`);
  }

  const { error: profErr } = await supabase.from('profiles').upsert({
    id: user.id,
    email,
    display_name: displayName,
    role: 'admin',
    preferred_currency: 'PHP',
    is_active: true,
  });

  if (profErr) throw profErr;
  console.log(`Admin profile ready for ${email} (role = admin).`);
}

run().catch((err) => {
  console.error('Failed to provision admin user:', err.message);
  process.exit(1);
});
