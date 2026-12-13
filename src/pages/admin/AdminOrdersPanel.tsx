import React, { useState } from 'react';
import { Check, RefreshCw, RotateCcw, Send, Trash2, Upload } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { formatMoney } from '../../lib/currency';
import { dataService } from '../../services/dataService';
import type {
  Order,
  OrderAsset,
  OrderEvent,
  OrderMessage,
  OrderStatus,
  Payment,
  Product,
  Profile,
  WaitlistEntry,
} from '../../types';

interface AdminOrdersPanelProps {
  adminId: string;
  orders: Order[];
  products: Product[];
  profiles: Profile[];
  waitlist: WaitlistEntry[];
  onRefresh: () => Promise<void>;
}

const ALL_STATUSES: OrderStatus[] = [
  'pending_deposit',
  'deposit_paid',
  'in_progress',
  'awaiting_approval',
  'balance_due',
  'completed',
  'cancelled',
  'refunded',
];

export function AdminOrdersPanel({
  adminId,
  orders,
  products,
  profiles,
  waitlist,
  onRefresh,
}: AdminOrdersPanelProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders[0]?.id || null
  );
  const [detail, setDetail] = useState<{
    order: Order;
    assets: OrderAsset[];
    events: OrderEvent[];
    messages: OrderMessage[];
    payments: Payment[];
  } | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [statusNote, setStatusNote] = useState('');
  const [nextStatus, setNextStatus] = useState<OrderStatus>('in_progress');
  const [msgText, setMsgText] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSelected = async (orderId: string) => {
    setSelectedOrderId(orderId);
    setFeedback(null);
    const res = await dataService.getOrderDetail(orderId);
    setDetail({
      order: res.order,
      assets: res.assets,
      events: res.events,
      messages: res.messages,
      payments: res.payments,
    });
    setNextStatus(res.order.status);
    const urls: Record<string, string> = {};
    for (const a of res.assets) {
      try {
        urls[a.id] = await dataService.getAssetSignedUrl(a);
      } catch {
        // ignore
      }
    }
    setSignedUrls(urls);
  };

  React.useEffect(() => {
    if (selectedOrderId) {
      loadSelected(selectedOrderId).catch(() => {});
    }
  }, [selectedOrderId]);

  const filtered =
    statusFilter === 'all'
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const handleStatusChange = async (target: OrderStatus, customNote?: string) => {
    if (!detail) return;
    setBusy(true);
    setFeedback(null);
    try {
      await dataService.adminUpdateOrderStatus({
        orderId: detail.order.id,
        toStatus: target,
        note: customNote || statusNote || `Status updated to ${target} by admin.`,
        actorId: adminId,
      });
      setStatusNote('');
      await onRefresh();
      await loadSelected(detail.order.id);
      setFeedback(`Order status updated to ${target}.`);
    } catch (err) {
      setFeedback((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadAsset = async (kind: 'preview' | 'final', file: File) => {
    if (!detail) return;
    setBusy(true);
    setFeedback(null);
    try {
      await dataService.adminUploadOrderAsset({
        orderId: detail.order.id,
        kind,
        file,
        uploadedBy: adminId,
      });
      if (kind === 'preview' && detail.order.status === 'in_progress') {
        await dataService.adminUpdateOrderStatus({
          orderId: detail.order.id,
          toStatus: 'awaiting_approval',
          note: 'Watermarked preview uploaded for buyer approval.',
          actorId: adminId,
        });
      }
      await onRefresh();
      await loadSelected(detail.order.id);
      setFeedback(`${kind === 'preview' ? 'Preview' : 'Final file'} uploaded.`);
    } catch (err) {
      setFeedback((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await dataService.adminIssueRefund({
        orderId: detail.order.id,
        actorId: adminId,
        note: statusNote || 'Refund issued by admin.',
      });
      await onRefresh();
      await loadSelected(detail.order.id);
      setFeedback('Order refunded and slot freed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResyncPayment = async (paymentId: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await dataService.simulateMockWebhook({
        paymentId,
        orderId: detail.order.id,
        outcome: 'paid',
      });
      await onRefresh();
      await loadSelected(detail.order.id);
      setFeedback('Payment synced & confirmed.');
    } catch (err) {
      setFeedback((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !msgText.trim()) return;
    setBusy(true);
    try {
      await dataService.sendOrderMessage(detail.order.id, adminId, msgText.trim());
      setMsgText('');
      await loadSelected(detail.order.id);
    } finally {
      setBusy(false);
    }
  };

  const activeWaitlist = waitlist.filter(
    (w) => w.status === 'waiting' || w.status === 'notified'
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Orders List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Orders ({filtered.length})</h2>
            <select
              aria-label="Filter orders by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-2.5 text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
            {filtered.map((o) => {
              const prod = products.find((p) => p.id === o.product_id);
              const buyer = profiles.find((p) => p.id === o.buyer_id);
              const selected = o.id === selectedOrderId;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => loadSelected(o.id)}
                  className={`w-full text-left card-surface p-4 transition-colors cursor-pointer ${
                    selected ? 'border-[var(--color-primary-deep)] ring-2 ring-[var(--color-primary-deep)]/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[var(--color-primary-deep)]">
                      {o.order_number}
                    </span>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--color-ink)]">
                    {prod?.title || 'Commission'}
                  </p>
                  <div className="mt-1 flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
                    <span>{buyer?.display_name || buyer?.email || 'Buyer'}</span>
                    <span className="font-bold">{formatMoney(o.total_amount, o.currency)}</span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="card-surface p-6 text-sm text-[var(--color-ink-muted)] text-center">
                No orders match this status.
              </div>
            )}
          </div>
        </div>

        {/* Selected Order Detail */}
        <div className="lg:col-span-7">
          {!detail ? (
            <div className="card-surface p-8 text-center text-sm text-[var(--color-ink-muted)]">
              Select an order to review brief, update status, or upload deliverables.
            </div>
          ) : (
            <div className="card-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-soft)] pb-3">
                <div>
                  <h3 className="text-xl font-extrabold font-mono">{detail.order.order_number}</h3>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Buyer:{' '}
                    {profiles.find((p) => p.id === detail.order.buyer_id)?.email ||
                      detail.order.buyer_id}{' '}
                    · Usage: {detail.order.usage_type}
                  </p>
                </div>
                <StatusBadge status={detail.order.status} />
              </div>

              {feedback && (
                <div className="rounded-lg bg-[var(--color-info-bg)] border border-[var(--color-info-border)] px-3 py-2 text-xs font-semibold text-[var(--color-info-text)]">
                  {feedback}
                </div>
              )}

              {/* Brief & References */}
              <div className="rounded-lg bg-[var(--color-surface-subtle)] border border-[var(--color-soft)] p-4 text-sm space-y-2">
                <p className="font-bold">Commission Brief</p>
                <p className="text-[var(--color-ink-muted)] whitespace-pre-wrap">
                  {detail.order.brief?.description}
                </p>
                {detail.order.brief?.notes && (
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    <strong>Notes:</strong> {detail.order.brief.notes}
                  </p>
                )}
                <p className="text-xs">
                  Add-ons: {detail.order.extra_characters} char, {detail.order.extra_backgrounds} bg ·
                  Total {formatMoney(detail.order.total_amount, detail.order.currency)} (Deposit{' '}
                  {formatMoney(detail.order.deposit_amount, detail.order.currency)} / Balance{' '}
                  {formatMoney(detail.order.balance_amount, detail.order.currency)})
                </p>
              </div>

              {/* Quick Actions */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {detail.order.status === 'deposit_paid' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange('in_progress', 'Artist accepted the brief.')}
                        className="btn-primary text-xs"
                      >
                        <Check className="h-4 w-4" /> Accept Order
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleStatusChange('cancelled', 'Order declined (content/availability).')
                        }
                        className="btn-secondary text-xs text-[var(--color-error-text)] border-[var(--color-error-border)]"
                      >
                        Decline & Cancel
                      </button>
                    </>
                  )}

                  {detail.order.status === 'awaiting_approval' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleStatusChange('balance_due', 'Admin marked ready for balance payment.')
                      }
                      className="btn-primary text-xs"
                    >
                      Request Balance Payment
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-dashed border-[var(--color-primary)] bg-[var(--color-soft-tint)]/40 px-3 text-xs font-bold text-[var(--color-primary-deep)] cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>Upload Watermarked Preview</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAsset('preview', f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <label className="flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-dashed border-[var(--color-primary-deep)] bg-white px-3 text-xs font-bold text-[var(--color-primary-deep)] cursor-pointer">
                    <Upload className="h-4 w-4" />
                    <span>Upload Final High-Res File</span>
                    <input
                      type="file"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAsset('final', f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Manual status + note + refund */}
                <div className="pt-2 border-t border-[var(--color-soft)] flex flex-col sm:flex-row gap-2">
                  <select
                    aria-label="Set order status"
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-2.5 text-xs font-semibold"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Status log note..."
                    className="flex-1 min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange(nextStatus)}
                    className="btn-secondary text-xs"
                  >
                    Update Status
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleRefund}
                    className="btn-secondary text-xs text-[var(--color-error-text)] border-[var(--color-error-border)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Refund
                  </button>
                </div>
              </div>

              {/* Assets & Payments */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-bold mb-1.5">Assets ({detail.assets.length})</p>
                  <ul className="space-y-1">
                    {detail.assets.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          [{a.kind}] {a.file_name}
                        </span>
                        {signedUrls[a.id] && (
                          <a
                            href={signedUrls[a.id]}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-[var(--color-primary-deep)] underline shrink-0"
                          >
                            View
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-bold mb-1.5">Payments ({detail.payments.length})</p>
                  <ul className="space-y-1.5">
                    {detail.payments.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2">
                        <span>
                          {p.kind} · {p.provider} ({p.status})
                        </span>
                        {p.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleResyncPayment(p.id)}
                            className="inline-flex items-center gap-1 font-bold text-[var(--color-primary-deep)] underline cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" /> Re-sync
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Messages */}
              <div className="pt-2 border-t border-[var(--color-soft)] space-y-2">
                <p className="text-xs font-bold">Messages ({detail.messages.length})</p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto text-xs">
                  {detail.messages.map((m) => (
                    <div key={m.id} className="rounded bg-[var(--color-soft-tint)]/60 p-2">
                      <strong>{m.sender_id === adminId ? 'Artist' : 'Buyer'}:</strong> {m.body}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Reply to buyer..."
                    className="flex-1 min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-xs"
                  />
                  <button type="submit" disabled={busy} className="btn-primary text-xs">
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Waitlist Management */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="text-lg font-bold">Waitlist Queue ({activeWaitlist.length})</h2>
        {activeWaitlist.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-muted)]">No active waitlist entries.</p>
        ) : (
          <div className="space-y-2">
            {activeWaitlist.map((entry) => {
              const buyer = profiles.find((p) => p.id === entry.user_id);
              const tier = products.find((p) => p.id === entry.product_id);
              return (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-soft)] bg-white p-3 text-xs"
                >
                  <div>
                    <span className="font-bold">{buyer?.display_name || buyer?.email}</span> ·{' '}
                    <span>Tier: {tier?.title}</span> ·{' '}
                    <span className="uppercase font-bold text-[var(--color-primary-deep)]">
                      {entry.status}
                    </span>
                    {entry.claim_expires_at && (
                      <span className="text-[var(--color-ink-muted)]">
                        {' '}
                        (Hold expires {new Date(entry.claim_expires_at).toLocaleString()})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => dataService.adminRemoveWaitlistEntry(entry.id).then(onRefresh)}
                    className="inline-flex items-center gap-1 font-bold text-[var(--color-error-text)] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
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
