import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  Lock,
  MessageSquare,
  RefreshCw,
  Send,
  Star,
  X,
} from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { SeoHead } from '../components/SeoHead';
import { StarRatingInput } from '../components/StarRating';
import { StatusBadge } from '../components/StatusBadge';
import { useApp } from '../context/AppContext';
import { formatMoney, ORDER_STATUS_META } from '../lib/currency';
import { dataService } from '../services/dataService';
import type {
  Order,
  OrderAsset,
  OrderEvent,
  OrderMessage,
  Payment,
  PaymentProvider,
  Product,
  Profile,
} from '../types';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, authLoading, reviews, refreshAll } = useApp();

  const [order, setOrder] = useState<Order | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [buyer, setBuyer] = useState<Profile | null>(null);
  const [assets, setAssets] = useState<OrderAsset[]>([]);
  const [events, setEvents] = useState<OrderEvent[]>([]);
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [payProvider, setPayProvider] = useState<PaymentProvider>('paypal');
  const [revisionNote, setRevisionNote] = useState('');
  const [messageText, setMessageText] = useState('');
  const [activePreviewAsset, setActivePreviewAsset] = useState<OrderAsset | null>(null);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSaved, setRevSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setErr(null);
    try {
      const detail = await dataService.getOrderDetail(id);
      setOrder(detail.order);
      setProduct(detail.product);
      setBuyer(detail.buyer);
      setAssets(detail.assets);
      setEvents(detail.events);
      setMessages(detail.messages);
      setPayments(detail.payments);
      setPayProvider(detail.order.currency === 'PHP' ? 'gcash' : 'paypal');

      const urls: Record<string, string> = {};
      for (const a of detail.assets) {
        if (a.kind !== 'final' || detail.order.status === 'completed') {
          try {
            urls[a.id] = await dataService.getAssetSignedUrl(a);
          } catch {
            // ignore
          }
        }
      }
      setSignedUrls(urls);
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (user) loadOrder();
  }, [user, loadOrder]);

  useEffect(() => {
    if (!order) return;
    const existing = reviews.find((r) => r.order_id === order.id);
    if (existing) {
      setRevRating(existing.rating);
      setRevTitle(existing.title);
      setRevComment(existing.comment);
    }
  }, [order, reviews]);

  const handleSaveOrderReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !user) return;
    setBusy(true);
    setErr(null);
    setRevSaved(null);
    try {
      await dataService.submitProductReview({
        productId: order.product_id,
        orderId: order.id,
        buyerId: user.id,
        buyerName: user.display_name,
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      await refreshAll();
      setRevSaved('Your rating & review have been published!');
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!authLoading && !user) {
    return <Navigate to={`/login?next=/orders/${id}`} replace />;
  }

  const handlePay = async (kind: 'deposit' | 'balance') => {
    if (!order) return;
    setBusy(true);
    setErr(null);
    try {
      const session = await dataService.createPaymentSession({
        orderId: order.id,
        kind,
        provider: payProvider,
      });
      const mockUrl = new URL(session.checkoutUrl, window.location.origin);
      navigate(`${mockUrl.pathname}${mockUrl.search}`);
    } catch (error) {
      setErr((error as Error).message);
      setBusy(false);
    }
  };

  const handleApprovePreview = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await dataService.approvePreview(order.id);
      await loadOrder();
      await refreshAll();
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !user || !revisionNote.trim()) return;
    setBusy(true);
    try {
      await dataService.requestRevision(order.id, user.id, revisionNote.trim());
      setRevisionNote('');
      await loadOrder();
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !user || !messageText.trim()) return;
    setBusy(true);
    try {
      await dataService.sendOrderMessage(order.id, user.id, messageText.trim());
      setMessageText('');
      await loadOrder();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <SeoHead title="Order Details — Illustrative Insomniac" description="Commission order details." noindex />
        <p className="text-sm text-[var(--color-ink-muted)]">Loading order...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <SeoHead title="Order Not Found — Illustrative Insomniac" description="Order not found." noindex />
        <h1 className="text-2xl font-bold">Order not found</h1>
        {err && <p className="mt-2 text-sm text-[var(--color-error-text)]">{err}</p>}
        <Link to="/account" className="mt-4 btn-primary">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const references = assets.filter((a) => a.kind === 'reference');
  const previews = assets.filter((a) => a.kind === 'preview');
  const finals = assets.filter((a) => a.kind === 'final');
  const revisionsRemaining = Math.max(0, (product?.included_revisions ?? 0) - order.revisions_used);

  return (
    <>
      <SeoHead
        title={`Order ${order.order_number} — Illustrative Insomniac`}
        description="Track your commission order status, previews, payments, and final downloads."
        noindex
      />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-6">
        <div className="rounded-lg border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-4 py-3 text-sm font-semibold text-[var(--color-info-text)] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Demo: no real payments — simulated payment status and delivery preview.</span>
        </div>

        {searchParams.get('confirmed') === '1' && (
          <div className="rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4 text-sm text-[var(--color-success-text)] flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>
              <strong>Payment Confirmed!</strong> Your order status has been updated via the webhook.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/account" className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline">
              ← Back to My Orders
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold font-mono">{order.order_number}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
              {product?.title || 'Commission'} · {ORDER_STATUS_META[order.status].description}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-[var(--color-ink-muted)]">Total</p>
            <p className="text-2xl font-extrabold text-[var(--color-primary-deep)]">
              {formatMoney(order.total_amount, order.currency)}
            </p>
          </div>
        </div>

        {err && <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>}

        {/* Payment Action Card (Deposit or Balance Due) */}
        {(order.status === 'pending_deposit' || order.status === 'balance_due') && (
          <div className="card-surface p-5 sm:p-6 border-[var(--color-primary)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--color-primary-deep)]">
                  {order.status === 'pending_deposit'
                    ? `Deposit Payment Due: ${formatMoney(order.deposit_amount, order.currency)}`
                    : `Remaining Balance Due: ${formatMoney(order.balance_amount, order.currency)}`}
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {order.status === 'pending_deposit' && order.expires_at
                    ? `Slot held until ${new Date(order.expires_at).toLocaleString()}.`
                    : 'Settle the balance to unlock final high-resolution file downloads.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {order.currency === 'PHP' && (
                  <button
                    type="button"
                    onClick={() => setPayProvider('gcash')}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                      payProvider === 'gcash'
                        ? 'bg-[var(--color-primary-deep)] text-white border-[var(--color-primary-deep)]'
                        : 'bg-white border-[var(--color-soft)]'
                    }`}
                  >
                    GCash
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPayProvider('paypal')}
                  className={`min-h-[40px] px-3 rounded-lg text-xs font-bold border cursor-pointer ${
                    payProvider === 'paypal'
                      ? 'bg-[var(--color-primary-deep)] text-white border-[var(--color-primary-deep)]'
                      : 'bg-white border-[var(--color-soft)]'
                  }`}
                >
                  PayPal
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handlePay(order.status === 'pending_deposit' ? 'deposit' : 'balance')
                  }
                  className="btn-primary text-sm"
                >
                  <CreditCard className="h-4 w-4" />
                  Pay Now
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {/* Watermarked Previews & Approval */}
            <div className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Watermarked Previews & Revisions</h2>
                <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Revisions: {order.revisions_used} / {product?.included_revisions ?? 0} used
                </span>
              </div>

              {previews.length === 0 ? (
                <p className="text-sm text-[var(--color-ink-muted)]">
                  No previews uploaded yet. The artist will post a watermarked WIP/preview here once ready.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {previews.map((prev) => {
                    const src = signedUrls[prev.id] || prev.storage_path;
                    return (
                      <div key={prev.id} className="rounded-lg border border-[var(--color-soft)] p-2.5 bg-white space-y-2">
                        <ArtworkFrame
                          src={src}
                          alt={prev.file_name || 'Watermarked preview'}
                          label={prev.file_name || 'Watermarked WIP'}
                          aspect="4/3"
                          watermarked
                        />
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs truncate font-medium">{prev.file_name}</p>
                          <button
                            type="button"
                            onClick={() => setActivePreviewAsset(prev)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary-deep)] hover:underline shrink-0 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Inspect
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {order.status === 'awaiting_approval' && (
                <div className="pt-3 border-t border-[var(--color-soft)] space-y-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleApprovePreview}
                    className="btn-primary w-full"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve Preview & Proceed to Balance ({formatMoney(order.balance_amount, order.currency)})
                  </button>

                  {revisionsRemaining > 0 && (
                    <form onSubmit={handleRevision} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={revisionNote}
                        onChange={(e) => setRevisionNote(e.target.value)}
                        placeholder={`Describe revision (${revisionsRemaining} remaining)...`}
                        className="flex-1 min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                      />
                      <button type="submit" disabled={busy || !revisionNote.trim()} className="btn-secondary text-xs">
                        <RefreshCw className="h-4 w-4" />
                        Request Revision
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            {/* Final Downloads (Locked until completed) */}
            <div className="card-surface p-5 space-y-3">
              <h2 className="text-lg font-bold flex items-center gap-2">
                {order.status === 'completed' ? (
                  <Download className="h-5 w-5 text-[var(--color-success-text)]" />
                ) : (
                  <Lock className="h-5 w-5 text-[var(--color-ink-muted)]" />
                )}
                Final High-Resolution Files
              </h2>

              {order.status !== 'completed' ? (
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Final files remain locked until you approve the preview and complete the remaining balance payment.
                </p>
              ) : finals.length === 0 ? (
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Balance confirmed! The artist is finalizing your high-resolution upload.
                </p>
              ) : (
                <ul className="space-y-2">
                  {finals.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)]/40 px-4 py-3"
                    >
                      <span className="text-sm font-semibold truncate pr-3">{file.file_name}</span>
                      <a
                        href={signedUrls[file.id] || '#'}
                        download={file.file_name || 'commission-final'}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary text-xs"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Rate Commission Tier (Available when completed) */}
            {order.status === 'completed' && user?.id === order.buyer_id && (
              <form onSubmit={handleSaveOrderReview} className="card-surface p-5 space-y-3 border-[var(--color-primary)]">
                <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--color-primary-deep)]">
                  <Star className="h-5 w-5 fill-[#F59E0B] text-[#D97706]" aria-hidden="true" />
                  Rate This Commission Tier ({product?.title || 'Tier'})
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Your verified rating helps other buyers choose a tier.
                </p>
                <StarRatingInput value={revRating} onChange={setRevRating} />
                <input
                  type="text"
                  required
                  placeholder="Review headline"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Share your experience with the preview, turnaround, and final artwork..."
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  className="w-full rounded-lg border border-[var(--color-soft)] bg-white p-3 text-sm"
                />
                {revSaved && (
                  <p className="text-xs font-semibold text-[var(--color-success-text)]">{revSaved}</p>
                )}
                <button type="submit" disabled={busy} className="btn-primary text-sm">
                  Save Rating &amp; Review
                </button>
              </form>
            )}

            {/* Messages */}
            <div className="card-surface p-5 space-y-4">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-[var(--color-primary)]" />
                Order Messages
              </h2>
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {messages.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-muted)]">No messages yet.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg p-3 text-sm ${
                        m.sender_id === buyer?.id
                          ? 'bg-[var(--color-soft-tint)] ml-6'
                          : 'bg-white border border-[var(--color-soft)] mr-6'
                      }`}
                    >
                      <p className="text-xs font-bold text-[var(--color-primary-deep)]">
                        {m.sender_id === buyer?.id ? buyer?.display_name || 'Buyer' : 'Artist'} ·{' '}
                        <span className="font-normal text-[var(--color-ink-muted)]">
                          {new Date(m.created_at).toLocaleString()}
                        </span>
                      </p>
                      <p className="mt-1">{m.body}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
                <button type="submit" disabled={busy || !messageText.trim()} className="btn-primary text-sm">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Right Sidebar: Brief, Payments, Timeline */}
          <div className="lg:col-span-5 space-y-6">
            <div className="card-surface p-5 space-y-3 text-sm">
              <h2 className="text-base font-bold">Commission Brief</h2>
              <p className="text-[var(--color-ink-muted)] whitespace-pre-wrap">
                {order.brief?.description}
              </p>
              {order.brief?.notes && (
                <p className="text-xs text-[var(--color-ink-muted)]">
                  <strong>Notes:</strong> {order.brief.notes}
                </p>
              )}
              <div className="pt-2 border-t border-[var(--color-soft)] text-xs space-y-1">
                <p>
                  <strong>Usage:</strong> {order.usage_type}
                </p>
                <p>
                  <strong>Add-ons:</strong> {order.extra_characters} extra character(s),{' '}
                  {order.extra_backgrounds} extra background(s)
                </p>
                <p>
                  <strong>Deposit:</strong> {formatMoney(order.deposit_amount, order.currency)} ·{' '}
                  <strong>Balance:</strong> {formatMoney(order.balance_amount, order.currency)}
                </p>
              </div>
              {references.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold mb-2">Uploaded References ({references.length})</p>
                  <div className="grid grid-cols-3 gap-2">
                    {references.map((ref) => (
                      <a
                        key={ref.id}
                        href={signedUrls[ref.id] || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded border border-[var(--color-soft)] overflow-hidden bg-white"
                      >
                        {signedUrls[ref.id] ? (
                          <img
                            src={signedUrls[ref.id]}
                            alt={ref.file_name}
                            className="h-16 w-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] p-1 block truncate">{ref.file_name}</span>
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="card-surface p-5 space-y-3">
              <h2 className="text-base font-bold">Payment Records</h2>
              {payments.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)]">No payment attempts yet.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {payments.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-lg border border-[var(--color-soft)] bg-white p-2.5 flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold uppercase">
                          {p.kind} · {p.provider} ({p.status})
                        </p>
                        <p className="text-[var(--color-ink-muted)] font-mono">{p.provider_ref}</p>
                      </div>
                      <span className="font-bold">{formatMoney(p.amount, p.currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card-surface p-5 space-y-3">
              <h2 className="text-base font-bold">Status History</h2>
              <ol className="space-y-2.5 text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="border-l-2 border-[var(--color-primary)] pl-3">
                    <p className="font-bold text-[var(--color-ink)]">
                      {ev.to_status}
                    </p>
                    <p className="text-[var(--color-ink-muted)]">{ev.note}</p>
                    <p className="text-[10px] text-[var(--color-ink-muted)]">
                      {new Date(ev.created_at).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      {activePreviewAsset && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Watermarked client preview lightbox"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl rounded-2xl bg-[var(--color-bg)] p-4 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--color-ink)]">
                  Watermarked WIP Preview
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  {activePreviewAsset.file_name} · Final high-resolution file unlocks after balance payment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePreviewAsset(null)}
                aria-label="Close preview lightbox"
                className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ArtworkFrame
              src={signedUrls[activePreviewAsset.id] || activePreviewAsset.storage_path}
              alt={activePreviewAsset.file_name || 'Watermarked WIP preview'}
              label={activePreviewAsset.file_name}
              aspect="4/3"
              watermarked
            />
          </div>
        </div>
      )}
    </>
  );
}
