import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Clock, ExternalLink, Save, Sparkles } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/currency';
import { dataService } from '../services/dataService';
import type { Currency, Order } from '../types';

export function AccountPage() {
  const { user, authLoading, products, myWaitlist, refreshAll } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [preferredCurrency, setPreferredCurrency] = useState<Currency>(
    user?.preferred_currency || 'PHP'
  );
  const [contactHandle, setContactHandle] = useState(user?.contact_handle || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setDisplayName(user.display_name);
    setPreferredCurrency(user.preferred_currency);
    setContactHandle(user.contact_handle || '');
    setLoadingOrders(true);
    dataService
      .getBuyerOrders(user.id)
      .then(setOrders)
      .finally(() => setLoadingOrders(false));
  }, [user]);

  if (!authLoading && !user) {
    return <Navigate to="/login?next=/account" replace />;
  }
  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await dataService.updateProfile(user.id, {
        display_name: displayName.trim(),
        preferred_currency: preferredCurrency,
        contact_handle: contactHandle.trim(),
      });
      await refreshAll();
      setSavedMsg('Profile saved.');
    } finally {
      setSaving(false);
    }
  };

  const activeWaitlist = myWaitlist.filter(
    (w) => w.status === 'waiting' || w.status === 'notified'
  );

  return (
    <>
      <SeoHead
        title="My Account & Orders — Illustrative Insomniac"
        description="View your commission order history, waitlist status, and profile settings."
        noindex
      />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">My Account & Orders</h1>
            <p className="text-sm text-[var(--color-ink-muted)]">{user.email}</p>
          </div>
          <Link to="/commissions" className="btn-primary">
            Commission New Artwork
          </Link>
        </div>

        {/* Waitlist Notices */}
        {activeWaitlist.length > 0 && (
          <div className="space-y-3">
            {activeWaitlist.map((entry) => {
              const tier = products.find((p) => p.id === entry.product_id);
              return (
                <div
                  key={entry.id}
                  className="card-surface p-4 border-[var(--color-primary)] bg-[var(--color-info-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5">
                    {entry.status === 'notified' ? (
                      <Sparkles className="h-5 w-5 text-[var(--color-primary-deep)] shrink-0 mt-0.5" />
                    ) : (
                      <Clock className="h-5 w-5 text-[var(--color-primary)] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-[var(--color-primary-deep)]">
                        {entry.status === 'notified'
                          ? 'Slot Held for You! Claim within 24 hours'
                          : 'You are on the Waitlist'}
                      </p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        Tier watched: {tier?.title || 'Commission'}
                        {entry.claim_expires_at &&
                          ` · Expires ${new Date(entry.claim_expires_at).toLocaleString()}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {entry.status === 'notified' && tier && (
                      <Link to={`/product/${tier.slug}`} className="btn-primary text-xs">
                        Claim Slot
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => dataService.leaveWaitlist(entry.id).then(refreshAll)}
                      className="btn-secondary text-xs"
                    >
                      Leave Waitlist
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Orders List */}
          <div className="lg:col-span-8 space-y-4">
            <h2 className="text-xl font-bold">Order History</h2>
            {loadingOrders ? (
              <div className="card-surface p-6 text-sm text-[var(--color-ink-muted)]">
                Loading orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="card-surface p-8 text-center space-y-3">
                <p className="font-bold">You have not placed any commission orders yet.</p>
                <Link to="/commissions" className="btn-primary">
                  Browse Commission Tiers
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const prod = products.find((p) => p.id === order.product_id);
                  return (
                    <Link
                      key={order.id}
                      to={`/orders/${order.id}`}
                      className="card-surface p-4 sm:p-5 block hover:border-[var(--color-primary)] transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-sm font-bold text-[var(--color-primary-deep)]">
                            {order.order_number}
                          </span>
                          <StatusBadge status={order.status} />
                        </div>
                        <span className="text-base font-extrabold">
                          {formatMoney(order.total_amount, order.currency)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                        <span>
                          {prod?.title || 'Commission'} · {order.usage_type} · Placed{' '}
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-[var(--color-primary-deep)]">
                          Open Order <ExternalLink className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Profile Editor */}
          <div className="lg:col-span-4">
            <form onSubmit={handleSaveProfile} className="card-surface p-5 space-y-4">
              <h2 className="text-lg font-bold">Profile Settings</h2>
              <div>
                <label htmlFor="prof-name" className="block text-xs font-semibold mb-1">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-currency" className="block text-xs font-semibold mb-1">
                  Preferred Currency
                </label>
                <select
                  id="prof-currency"
                  value={preferredCurrency}
                  onChange={(e) => setPreferredCurrency(e.target.value as Currency)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                >
                  <option value="PHP">PHP (₱)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div>
                <label htmlFor="prof-handle" className="block text-xs font-semibold mb-1">
                  Contact Handle (Discord / Instagram)
                </label>
                <input
                  id="prof-handle"
                  type="text"
                  value={contactHandle}
                  onChange={(e) => setContactHandle(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>
              {savedMsg && (
                <p className="text-xs font-semibold text-[var(--color-success-text)]">
                  {savedMsg}
                </p>
              )}
              <button type="submit" disabled={saving} className="btn-secondary w-full">
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : 'Save Profile'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
