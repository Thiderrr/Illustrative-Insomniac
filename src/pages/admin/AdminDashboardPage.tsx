import React, { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  BarChart3,
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { SeoHead } from '../../components/SeoHead';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { formatMoney } from '../../lib/currency';
import { dataService } from '../../services/dataService';
import type { Order, Payment, Product, ProductReview, Profile, WaitlistEntry } from '../../types';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminProductsPanel, AdminTaxonomyPanel } from './AdminCatalogPanel';
import { AdminOrdersPanel } from './AdminOrdersPanel';
import { AdminSettingsPanel, AdminUsersPanel } from './AdminUsersSettingsPanel';

type AdminTab =
  | 'overview'
  | 'analytics'
  | 'orders'
  | 'products'
  | 'taxonomy'
  | 'users'
  | 'settings';

export function AdminDashboardPage() {
  const { user, authLoading, categories, tags, settings, capacity, refreshAll } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allReviews, setAllReviews] = useState<ProductReview[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const loadAdminData = useCallback(async () => {
    const [catalog, adminData] = await Promise.all([
      dataService.getPublicCatalog(true),
      dataService.adminGetOverviewData(),
    ]);
    setAllProducts(catalog.products);
    setAllReviews(catalog.reviews);
    setOrders(adminData.orders);
    setProfiles(adminData.profiles);
    setWaitlist(adminData.waitlist);
    setPayments(adminData.payments);
  }, []);

  const handleFullRefresh = useCallback(async () => {
    await Promise.all([refreshAll(), loadAdminData()]);
  }, [refreshAll, loadAdminData]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  if (!authLoading && (!user || user.role !== 'admin')) {
    return <Navigate to="/login?next=/admin" replace />;
  }
  if (!user) return null;

  const newDepositPaid = orders.filter((o) => o.status === 'deposit_paid');
  const awaitingAction = orders.filter((o) =>
    ['deposit_paid', 'awaiting_approval', 'balance_due'].includes(o.status)
  );
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthPaid = payments.filter(
    (p) => p.status === 'paid' && p.created_at.startsWith(currentMonth)
  );
  const revPhp = monthPaid
    .filter((p) => p.currency === 'PHP')
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const revUsd = monthPaid
    .filter((p) => p.currency === 'USD')
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'analytics', label: 'Analytics Report', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'orders', label: 'Orders & Waitlist', icon: <ShoppingBag className="h-4 w-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="h-4 w-4" /> },
    { id: 'taxonomy', label: 'Categories & Tags', icon: <FolderTree className="h-4 w-4" /> },
    { id: 'users', label: 'Users', icon: <Users className="h-4 w-4" /> },
    { id: 'settings', label: 'Site Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <>
      <SeoHead
        title="Admin Dashboard — Illustrative Insomniac"
        description="Studio management dashboard."
        noindex
      />
      <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Studio Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-[var(--color-ink-muted)]">
              Manage commission tiers, taxonomy, orders, deliverables, users, and capacity settings.
            </p>
          </div>
          <span className="chip-soft rounded-full px-3.5 py-1.5 text-xs font-bold self-start">
            Active Queue: {capacity.active_count} / {capacity.max_active_commissions}
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--color-soft)] pb-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 min-h-[42px] px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[var(--color-primary-deep)] text-white'
                  : 'bg-white border border-[var(--color-soft)] text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card-surface p-5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  New Paid-Deposit Orders
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[var(--color-primary-deep)]">
                  {newDepositPaid.length}
                </p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Orders Awaiting Action
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
                  {awaitingAction.length}
                </p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Active Commissions / Limit
                </p>
                <p className="mt-1 text-3xl font-extrabold text-[var(--color-ink)]">
                  {capacity.active_count} / {capacity.max_active_commissions}
                </p>
              </div>
              <div className="card-surface p-5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Revenue This Month (Demo)
                </p>
                <p className="mt-1 text-lg font-extrabold text-[var(--color-primary-deep)]">
                  {formatMoney(revPhp, 'PHP')} · {formatMoney(revUsd, 'USD')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-surface p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setTab('orders')}
                    className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline cursor-pointer"
                  >
                    Manage all →
                  </button>
                </div>
                <div className="space-y-2">
                  {orders.slice(0, 5).map((o) => (
                    <div
                      key={o.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--color-soft)] bg-white p-3 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold">{o.order_number}</span>
                        <StatusBadge status={o.status} />
                      </div>
                      <span className="font-bold">{formatMoney(o.total_amount, o.currency)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card-surface p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Recent Signups</h2>
                  <button
                    type="button"
                    onClick={() => setTab('users')}
                    className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline cursor-pointer"
                  >
                    Manage users →
                  </button>
                </div>
                <div className="space-y-2">
                  {profiles.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--color-soft)] bg-white p-3 text-xs"
                    >
                      <div>
                        <p className="font-bold">{p.display_name}</p>
                        <p className="text-[var(--color-ink-muted)]">{p.email}</p>
                      </div>
                      <span className="chip-soft rounded-full px-2 py-0.5 uppercase font-bold">
                        {p.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'analytics' && (
          <AdminAnalyticsPanel
            orders={orders}
            products={allProducts}
            payments={payments}
            reviews={allReviews}
            onRefresh={handleFullRefresh}
          />
        )}

        {tab === 'orders' && (
          <AdminOrdersPanel
            adminId={user.id}
            orders={orders}
            products={allProducts}
            profiles={profiles}
            waitlist={waitlist}
            onRefresh={handleFullRefresh}
          />
        )}

        {tab === 'products' && (
          <AdminProductsPanel
            products={allProducts}
            categories={categories}
            tags={tags}
            onRefresh={handleFullRefresh}
          />
        )}

        {tab === 'taxonomy' && (
          <AdminTaxonomyPanel
            categories={categories}
            tags={tags}
            onRefresh={handleFullRefresh}
          />
        )}

        {tab === 'users' && (
          <AdminUsersPanel profiles={profiles} onRefresh={handleFullRefresh} />
        )}

        {tab === 'settings' && (
          <AdminSettingsPanel settings={settings} onRefresh={handleFullRefresh} />
        )}
      </div>
    </>
  );
}
