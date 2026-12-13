import { getAdminClient, jsonResponse, requireAdminUser } from './_lib/supabase.mjs';

export async function handler(event) {
  const supabase = getAdminClient();
  if (!supabase) {
    return jsonResponse(503, { error: 'Supabase service credentials not configured.' });
  }

  const auth = await requireAdminUser(event, supabase);
  if (auth.error) return auth.error;

  try {
    if (event.httpMethod === 'GET') {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) return jsonResponse(500, { error: error.message });
      return jsonResponse(200, { users: data || [] });
    }

    if (event.httpMethod === 'POST') {
      const { email, displayName, role, temporaryPassword, mode } = JSON.parse(event.body || '{}');
      if (!email || !['buyer', 'admin'].includes(role || 'buyer')) {
        return jsonResponse(400, { error: 'Valid email and role (buyer | admin) are required.' });
      }

      let createdUser;
      if (mode === 'password' && temporaryPassword) {
        const { data, error } = await supabase.auth.admin.createUser({
          email,
          password: temporaryPassword,
          email_confirm: true,
          user_metadata: { display_name: displayName || email.split('@')[0] },
        });
        if (error) return jsonResponse(400, { error: error.message });
        createdUser = data.user;
      } else {
        const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
          data: { display_name: displayName || email.split('@')[0] },
        });
        if (error) return jsonResponse(400, { error: error.message });
        createdUser = data.user;
      }

      if (createdUser?.id) {
        await supabase
          .from('profiles')
          .upsert({
            id: createdUser.id,
            email,
            display_name: displayName || email.split('@')[0],
            role: role || 'buyer',
            is_active: true,
          });
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', createdUser.id)
        .single();

      return jsonResponse(200, { user: profile });
    }

    if (event.httpMethod === 'PATCH') {
      const { userId, role, is_active, display_name } = JSON.parse(event.body || '{}');
      if (!userId) {
        return jsonResponse(400, { error: 'userId is required.' });
      }

      const updates = {};
      if (role && ['buyer', 'admin'].includes(role)) updates.role = role;
      if (typeof is_active === 'boolean') updates.is_active = is_active;
      if (typeof display_name === 'string') updates.display_name = display_name;

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) return jsonResponse(400, { error: error.message });
      return jsonResponse(200, { user: data });
    }

    return jsonResponse(405, { error: 'Method not allowed' });
  } catch (err) {
    return jsonResponse(500, { error: err.message || 'Admin user operation failed.' });
  }
}
