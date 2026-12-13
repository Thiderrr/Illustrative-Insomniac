import React, { useState } from 'react';
import { Save, UserPlus } from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { Profile, SiteSettings, UserRole } from '../../types';

export function AdminUsersPanel({
  profiles,
  onRefresh,
}: {
  profiles: Profile[];
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('buyer');
  const [mode, setMode] = useState<'invite' | 'password'>('invite');
  const [tempPassword, setTempPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.email.toLowerCase().includes(q) ||
      p.display_name.toLowerCase().includes(q)
    );
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await dataService.adminCreateUser({
        email,
        displayName,
        role,
        mode,
        temporaryPassword: tempPassword,
      });
      setEmail('');
      setDisplayName('');
      setTempPassword('');
      setMsg('User created / invited successfully.');
      await onRefresh();
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="card-surface p-5 space-y-4">
        <h2 className="text-lg font-bold">Add New User (Invite or Temporary Password)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
          <input
            type="text"
            placeholder="Display name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
          <select
            aria-label="User role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          >
            <option value="buyer">Buyer</option>
            <option value="admin">Admin</option>
          </select>
          <select
            aria-label="Provisioning mode"
            value={mode}
            onChange={(e) => setMode(e.target.value as 'invite' | 'password')}
            className="min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          >
            <option value="invite">Invite by email</option>
            <option value="password">Temporary password</option>
          </select>
        </div>
        {mode === 'password' && (
          <input
            type="password"
            required
            minLength={6}
            placeholder="Temporary password (min 6 chars)"
            value={tempPassword}
            onChange={(e) => setTempPassword(e.target.value)}
            className="w-full sm:w-80 min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
          />
        )}
        {err && <p className="text-xs font-semibold text-[var(--color-error-text)]">{err}</p>}
        {msg && <p className="text-xs font-semibold text-[var(--color-success-text)]">{msg}</p>}
        <button type="submit" disabled={busy} className="btn-primary text-xs">
          <UserPlus className="h-4 w-4" /> Create User
        </button>
      </form>

      <div className="card-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Users ({filtered.length})</h2>
          <input
            type="search"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[40px] w-full sm:w-64 rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
          />
        </div>

        <div className="space-y-2.5">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--color-soft)] bg-white p-3.5 text-sm"
            >
              <div>
                <p className="font-bold">
                  {u.display_name}{' '}
                  <span className="chip-soft rounded-full px-2 py-0.5 text-[10px] uppercase ml-1">
                    {u.role}
                  </span>
                  {!u.is_active && (
                    <span className="ml-1 rounded-full bg-[var(--color-error-bg)] text-[var(--color-error-text)] px-2 py-0.5 text-[10px]">
                      Inactive
                    </span>
                  )}
                </p>
                <p className="text-xs text-[var(--color-ink-muted)]">{u.email}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    dataService
                      .adminUpdateUser(u.id, {
                        role: u.role === 'admin' ? 'buyer' : 'admin',
                      })
                      .then(onRefresh)
                  }
                  className="btn-secondary text-xs"
                >
                  Make {u.role === 'admin' ? 'Buyer' : 'Admin'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dataService
                      .adminUpdateUser(u.id, { is_active: !u.is_active })
                      .then(onRefresh)
                  }
                  className="btn-secondary text-xs"
                >
                  {u.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPanel({
  settings,
  onRefresh,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await dataService.adminSaveSettings(form);
      await onRefresh();
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="card-surface p-5 sm:p-6 space-y-5 max-w-3xl">
      <h2 className="text-xl font-bold">Site & Commission Settings</h2>

      <label className="flex items-center gap-3 rounded-lg border border-[var(--color-soft)] bg-white p-3.5 cursor-pointer">
        <input
          type="checkbox"
          checked={form.commissions_open}
          onChange={(e) => setForm({ ...form, commissions_open: e.target.checked })}
          className="h-5 w-5 accent-[var(--color-primary-deep)]"
        />
        <div>
          <p className="text-sm font-bold">Commissions Open</p>
          <p className="text-xs text-[var(--color-ink-muted)]">
            When unchecked, ordering closes immediately while browsing stays public.
          </p>
        </div>
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div>
          <label className="block text-xs font-semibold mb-1">Max Active Commissions</label>
          <input
            type="number"
            min={1}
            value={form.max_active_commissions}
            onChange={(e) =>
              setForm({ ...form, max_active_commissions: Number(e.target.value) })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Max Waitlist Size</label>
          <input
            type="number"
            min={0}
            value={form.max_waitlist_size}
            onChange={(e) =>
              setForm({ ...form, max_waitlist_size: Number(e.target.value) })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Add-on Fee (USD)</label>
          <input
            type="number"
            min={0}
            value={form.addon_fee_usd}
            onChange={(e) => setForm({ ...form, addon_fee_usd: Number(e.target.value) })}
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Add-on Fee (PHP)</label>
          <input
            type="number"
            min={0}
            value={form.addon_fee_php}
            onChange={(e) => setForm({ ...form, addon_fee_php: Number(e.target.value) })}
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Max Add-ons Per Type</label>
          <input
            type="number"
            min={0}
            value={form.max_addons_per_type}
            onChange={(e) =>
              setForm({ ...form, max_addons_per_type: Number(e.target.value) })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Default Deposit %</label>
          <input
            type="number"
            min={10}
            max={100}
            value={form.default_deposit_percent}
            onChange={(e) =>
              setForm({ ...form, default_deposit_percent: Number(e.target.value) })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Order Expiry (Hours)</label>
          <input
            type="number"
            min={1}
            value={form.order_expiry_hours}
            onChange={(e) =>
              setForm({ ...form, order_expiry_hours: Number(e.target.value) })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Admin Notification Email</label>
          <input
            type="email"
            value={form.admin_notification_email}
            onChange={(e) =>
              setForm({ ...form, admin_notification_email: e.target.value })
            }
            className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3"
          />
        </div>
      </div>

      {saved && (
        <p className="text-xs font-semibold text-[var(--color-success-text)]">
          Settings saved successfully.
        </p>
      )}

      <button type="submit" disabled={saving} className="btn-primary">
        <Save className="h-4 w-4" />
        <span>{saving ? 'Saving...' : 'Save Site Settings'}</span>
      </button>
    </form>
  );
}
