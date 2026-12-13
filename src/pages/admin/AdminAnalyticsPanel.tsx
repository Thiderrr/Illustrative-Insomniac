import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  Star,
  TrendingUp,
} from 'lucide-react';
import { StarRating } from '../../components/StarRating';
import { formatMoney, ORDER_STATUS_META } from '../../lib/currency';
import { dataService } from '../../services/dataService';
import type { Order, OrderStatus, Payment, Product, ProductReview } from '../../types';

interface AdminAnalyticsPanelProps {
  orders: Order[];
  products: Product[];
  payments: Payment[];
  reviews: ProductReview[];
  onRefresh: () => Promise<void>;
}

const PIPELINE_ORDER: OrderStatus[] = [
  'pending_deposit',
  'deposit_paid',
  'in_progress',
  'awaiting_approval',
  'balance_due',
  'completed',
  'cancelled',
  'refunded',
];

export function AdminAnalyticsPanel({
  orders,
  products,
  payments,
  reviews,
  onRefresh,
}: AdminAnalyticsPanelProps) {
  const paidPayments = payments.filter((p) => p.status === 'paid');
  const totalPhp = paidPayments
    .filter((p) => p.currency === 'PHP')
    .reduce((s, p) => s + Number(p.amount), 0);
  const totalUsd = paidPayments
    .filter((p) => p.currency === 'USD')
    .reduce((s, p) => s + Number(p.amount), 0);

  const depositPaidPhp = paidPayments
    .filter((p) => p.currency === 'PHP' && p.kind === 'deposit')
    .reduce((s, p) => s + Number(p.amount), 0);
  const balancePaidPhp = paidPayments
    .filter((p) => p.currency === 'PHP' && p.kind === 'balance')
    .reduce((s, p) => s + Number(p.amount), 0);

  const completedOrders = orders.filter((o) => o.status === 'completed');
  const cancelledOrRefunded = orders.filter(
    (o) => o.status === 'cancelled' || o.status === 'refunded'
  );
  const completionRate =
    orders.length > 0 ? Math.round((completedOrders.length / orders.length) * 100) : 0;

  const avgTurnaroundDays =
    completedOrders.length > 0
      ? completedOrders.reduce((sum, o) => {
          const diffMs = Math.max(
            0,
            new Date(o.updated_at).getTime() - new Date(o.created_at).getTime()
          );
          return sum + Math.max(1, diffMs / 86400_000);
        }, 0) / completedOrders.length
      : 0;

  const publishedReviews = reviews.filter((r) => r.is_published);
  const avgRating =
    publishedReviews.length > 0
      ? publishedReviews.reduce((s, r) => s + r.rating, 0) / publishedReviews.length
      : 0;

  const maxStatusCount = Math.max(
    1,
    ...PIPELINE_ORDER.map((st) => orders.filter((o) => o.status === st).length)
  );

  const phpOrdersCount = orders.filter((o) => o.currency === 'PHP').length;
  const usdOrdersCount = orders.filter((o) => o.currency === 'USD').length;
  const gcashCount = paidPayments.filter((p) => p.provider === 'gcash').length;
  const paypalCount = paidPayments.filter((p) => p.provider === 'paypal').length;

  const tierRows = products.map((product) => {
    const tierOrders = orders.filter((o) => o.product_id === product.id);
    const tierCompleted = tierOrders.filter((o) => o.status === 'completed').length;
    const tierOrderIds = new Set(tierOrders.map((o) => o.id));
    const tierPaid = paidPayments.filter((p) => tierOrderIds.has(p.order_id));
    const revPhp = tierPaid
      .filter((p) => p.currency === 'PHP')
      .reduce((s, p) => s + Number(p.amount), 0);
    const revUsd = tierPaid
      .filter((p) => p.currency === 'USD')
      .reduce((s, p) => s + Number(p.amount), 0);
    const tierReviews = publishedReviews.filter((r) => r.product_id === product.id);
    const tierAvg =
      tierReviews.length > 0
        ? tierReviews.reduce((s, r) => s + r.rating, 0) / tierReviews.length
        : 0;
    return {
      product,
      orderCount: tierOrders.length,
      completedCount: tierCompleted,
      revPhp,
      revUsd,
      avgRating: tierAvg,
      reviewCount: tierReviews.length,
    };
  });

  const handleExportCsv = () => {
    const header = [
      'Tier',
      'Status',
      'Orders',
      'Completed',
      'Revenue PHP',
      'Revenue USD',
      'Avg Rating',
      'Reviews',
    ];
    const lines = [
      header.join(','),
      ...tierRows.map((row) =>
        [
          `"${row.product.title.replace(/"/g, '""')}"`,
          row.product.status,
          row.orderCount,
          row.completedCount,
          row.revPhp,
          row.revUsd,
          row.avgRating.toFixed(2),
          row.reviewCount,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `illustrative-insomniac-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--color-primary-deep)]" aria-hidden="true" />
            Studio Analytics Report
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Revenue, order pipeline conversion, tier performance, and verified client ratings.
          </p>
        </div>
        <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
          <Download className="h-4 w-4" aria-hidden="true" />
          Export Tier Report CSV
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            Paid Revenue (All Time)
          </p>
          <p className="mt-1.5 text-lg font-extrabold text-[var(--color-primary-deep)]">
            {formatMoney(totalPhp, 'PHP')} · {formatMoney(totalUsd, 'USD')}
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            PHP split: {formatMoney(depositPaidPhp, 'PHP')} deposits / {formatMoney(balancePaidPhp, 'PHP')} balances
          </p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success-text)]" />
            Completion Rate
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[var(--color-ink)]">
            {completionRate}%
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            {completedOrders.length} completed · {cancelledOrRefunded.length} cancelled/refunded
          </p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            Avg Turnaround (Completed)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[var(--color-ink)]">
            {completedOrders.length > 0 ? `${avgTurnaroundDays.toFixed(1)} days` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            Across {completedOrders.length} delivered commission{completedOrders.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#D97706]" />
            Overall Client Rating
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[var(--color-primary-deep)]">
            {publishedReviews.length > 0 ? `${avgRating.toFixed(1)} / 5` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-[var(--color-ink-muted)]">
            From {publishedReviews.length} published review{publishedReviews.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Pipeline Funnel & Payment Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card-surface p-5 space-y-3">
          <h3 className="text-base font-bold">Order Pipeline Breakdown ({orders.length} total)</h3>
          <div className="space-y-2.5">
            {PIPELINE_ORDER.map((status) => {
              const count = orders.filter((o) => o.status === status).length;
              const pct = Math.round((count / maxStatusCount) * 100);
              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {ORDER_STATUS_META[status].label}
                    </span>
                    <span className="font-bold text-[var(--color-primary-deep)]">{count}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[var(--color-soft-tint)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--color-primary-deep)] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 card-surface p-5 space-y-5">
          <div>
            <h3 className="text-base font-bold mb-2">Currency &amp; Gateway Split</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-[var(--color-soft)] bg-white p-3">
                <p className="text-[var(--color-ink-muted)]">PHP Orders</p>
                <p className="mt-1 text-lg font-extrabold text-[var(--color-primary-deep)]">
                  {phpOrdersCount}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--color-soft)] bg-white p-3">
                <p className="text-[var(--color-ink-muted)]">USD Orders</p>
                <p className="mt-1 text-lg font-extrabold text-[var(--color-primary-deep)]">
                  {usdOrdersCount}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--color-soft)] bg-white p-3">
                <p className="text-[var(--color-ink-muted)]">GCash Paid</p>
                <p className="mt-1 text-lg font-extrabold">{gcashCount}</p>
              </div>
              <div className="rounded-lg border border-[var(--color-soft)] bg-white p-3">
                <p className="text-[var(--color-ink-muted)]">PayPal Paid</p>
                <p className="mt-1 text-lg font-extrabold">{paypalCount}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold mb-2">Rating Distribution</h3>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const cnt = publishedReviews.filter((r) => r.rating === star).length;
                const pct =
                  publishedReviews.length > 0
                    ? Math.round((cnt / publishedReviews.length) * 100)
                    : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-xs">
                    <span className="w-8 font-semibold">{star} ★</span>
                    <div className="flex-1 h-2.5 rounded-full bg-[var(--color-soft-tint)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#F59E0B]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-bold">{cnt}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Tier Performance Table */}
      <div className="card-surface p-5 space-y-4">
        <h3 className="text-base font-bold">Commission Tier Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-soft)] text-[var(--color-ink-muted)]">
                <th className="py-2.5 pr-4 font-bold">Commission Tier</th>
                <th className="py-2.5 px-3 font-bold">Orders</th>
                <th className="py-2.5 px-3 font-bold">Completed</th>
                <th className="py-2.5 px-3 font-bold">Revenue (PHP)</th>
                <th className="py-2.5 px-3 font-bold">Revenue (USD)</th>
                <th className="py-2.5 pl-3 font-bold">Client Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-soft)]/60">
              {tierRows.map((row) => (
                <tr key={row.product.id}>
                  <td className="py-3 pr-4 font-bold text-[var(--color-ink)]">
                    {row.product.title}
                  </td>
                  <td className="py-3 px-3">{row.orderCount}</td>
                  <td className="py-3 px-3">{row.completedCount}</td>
                  <td className="py-3 px-3 font-semibold">{formatMoney(row.revPhp, 'PHP')}</td>
                  <td className="py-3 px-3 font-semibold">{formatMoney(row.revUsd, 'USD')}</td>
                  <td className="py-3 pl-3">
                    <StarRating rating={row.avgRating} count={row.reviewCount} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review Moderation */}
      <div className="card-surface p-5 space-y-3">
        <h3 className="text-base font-bold">Tier Reviews ({reviews.length})</h3>
        {reviews.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)]">No client reviews submitted yet.</p>
        ) : (
          <div className="space-y-2.5">
            {reviews.map((rev) => {
              const tier = products.find((p) => p.id === rev.product_id);
              return (
                <div
                  key={rev.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--color-soft)] bg-white p-3.5 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StarRating rating={rev.rating} />
                      <span className="font-bold text-[var(--color-primary-deep)]">
                        {tier?.title || 'Tier'}
                      </span>
                      <span className="text-[var(--color-ink-muted)]">
                        by {rev.buyer_name || 'Buyer'}
                      </span>
                    </div>
                    <p className="font-semibold text-[var(--color-ink)]">{rev.title}</p>
                    <p className="text-[var(--color-ink-muted)]">{rev.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      dataService
                        .adminToggleReviewPublished(rev.id, !rev.is_published)
                        .then(onRefresh)
                    }
                    className="btn-secondary text-xs shrink-0"
                  >
                    {rev.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Publish
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
