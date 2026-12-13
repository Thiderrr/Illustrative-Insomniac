import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CreditCard,
  Minus,
  Plus,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/currency';
import { dataService, validateReferenceFile } from '../services/dataService';
import type { Currency, PaymentProvider } from '../types';

export function CheckoutBriefPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, authLoading, products, settings, currency: globalCurrency, refreshAll } =
    useApp();

  const productSlug = searchParams.get('product') || '';
  const product = products.find((p) => p.slug === productSlug) || products[0];

  const [orderCurrency, setOrderCurrency] = useState<Currency>(() => {
    const paramCur = searchParams.get('currency');
    return paramCur === 'PHP' || paramCur === 'USD' ? paramCur : globalCurrency;
  });
  const [extraChars, setExtraChars] = useState(() =>
    Math.min(settings.max_addons_per_type, Math.max(0, Number(searchParams.get('chars') || 0)))
  );
  const [extraBgs, setExtraBgs] = useState(() =>
    Math.min(settings.max_addons_per_type, Math.max(0, Number(searchParams.get('bgs') || 0)))
  );
  const [usageType, setUsageType] = useState<'personal' | 'commercial'>('personal');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [contactHandle, setContactHandle] = useState(user?.contact_handle || '');
  const [noNsfwConfirmed, setNoNsfwConfirmed] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [provider, setProvider] = useState<PaymentProvider>(
    orderCurrency === 'PHP' ? 'gcash' : 'paypal'
  );
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (orderCurrency === 'USD' && provider === 'gcash') {
      setProvider('paypal');
    }
  }, [orderCurrency, provider]);

  useEffect(() => {
    if (user?.contact_handle && !contactHandle) {
      setContactHandle(user.contact_handle);
    }
  }, [user, contactHandle]);

  if (!authLoading && !user) {
    const nextUrl = `/checkout/brief?${searchParams.toString()}`;
    return <Navigate to={`/login?next=${encodeURIComponent(nextUrl)}`} replace />;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-bold">No published commission tier selected.</p>
        <Link to="/commissions" className="mt-4 btn-primary">
          Browse Tiers
        </Link>
      </div>
    );
  }

  const basePrice = orderCurrency === 'PHP' ? product.price_php : product.price_usd;
  const addonFee = orderCurrency === 'PHP' ? settings.addon_fee_php : settings.addon_fee_usd;
  const totalAmount = basePrice + (extraChars + extraBgs) * addonFee;
  const depositAmount = Number(((totalAmount * product.deposit_percent) / 100).toFixed(2));
  const balanceAmount = Number((totalAmount - depositAmount).toFixed(2));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (files.length + incoming.length > 5) {
      setErr('Maximum 5 reference images allowed.');
      return;
    }
    for (const f of incoming) {
      const fileErr = validateReferenceFile(f);
      if (fileErr) {
        setErr(fileErr);
        return;
      }
    }
    setErr(null);
    setFiles((prev) => [...prev, ...incoming]);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!noNsfwConfirmed) {
      setErr('You must confirm that your request contains no NSFW or gore.');
      return;
    }
    setSubmitting(true);
    setErr(null);
    try {
      const order = await dataService.createOrder({
        buyerId: user.id,
        productId: product.id,
        currency: orderCurrency,
        extraCharacters: extraChars,
        extraBackgrounds: extraBgs,
        usageType,
        brief: {
          description: description.trim(),
          notes: notes.trim(),
          no_nsfw_gore_confirmed: noNsfwConfirmed,
          contact_handle: contactHandle.trim(),
        },
        referenceFiles: files,
      });

      const session = await dataService.createPaymentSession({
        orderId: order.id,
        kind: 'deposit',
        provider,
      });
      await refreshAll();

      const mockUrl = new URL(session.checkoutUrl, window.location.origin);
      navigate(`${mockUrl.pathname}${mockUrl.search}`);
    } catch (error) {
      setErr((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title={`Commission Brief & Checkout — ${product.title}`}
        description="Submit your commission brief and pay the deposit."
        noindex
      />

      <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
        {/* Demo Banner (Section 4.5) */}
        <div className="mb-6 rounded-lg border border-[var(--color-info-border)] bg-[var(--color-info-bg)] px-4 py-3 text-sm font-semibold text-[var(--color-info-text)] flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Demo: no real payments — checkout uses a simulated payment provider.</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)] mb-6">
          Commission Brief & Deposit Checkout
        </h1>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Brief Fields */}
          <div className="lg:col-span-7 space-y-5">
            <div className="card-surface p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold">1. Commission Details</h2>

              <div>
                <label htmlFor="brief-desc" className="block text-sm font-semibold mb-1">
                  Character & Scene Description *
                </label>
                <textarea
                  id="brief-desc"
                  required
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe pose, expression, outfit colors, mood, and any must-have details..."
                  className="w-full rounded-lg border border-[var(--color-soft)] bg-white p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="brief-usage" className="block text-sm font-semibold mb-1">
                    Usage Type
                  </label>
                  <select
                    id="brief-usage"
                    value={usageType}
                    onChange={(e) => setUsageType(e.target.value as 'personal' | 'commercial')}
                    className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                  >
                    <option value="personal">Personal Use</option>
                    <option value="commercial">Commercial Use</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="brief-handle" className="block text-sm font-semibold mb-1">
                    Contact Handle (Optional)
                  </label>
                  <input
                    id="brief-handle"
                    type="text"
                    value={contactHandle}
                    onChange={(e) => setContactHandle(e.target.value)}
                    placeholder="Discord or Instagram"
                    className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="brief-notes" className="block text-sm font-semibold mb-1">
                  Additional Notes (Optional)
                </label>
                <input
                  id="brief-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Canvas orientation, color palette notes, etc."
                  className="w-full min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                />
              </div>

              {/* Reference Uploads */}
              <div>
                <label className="block text-sm font-semibold mb-1">
                  Reference Images (Up to 5 · JPG, PNG, WebP · Max 10 MB each)
                </label>
                <label className="mt-1 flex items-center justify-center gap-2 min-h-[56px] rounded-lg border-2 border-dashed border-[var(--color-soft)] bg-[var(--color-soft-tint)]/40 px-4 py-3 text-sm font-semibold text-[var(--color-primary-deep)] hover:border-[var(--color-primary)] cursor-pointer">
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Select Reference Images ({files.length}/5)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {files.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {files.map((f, i) => (
                      <li
                        key={`${f.name}-${i}`}
                        className="flex items-center justify-between rounded-md border border-[var(--color-soft)] bg-white px-3 py-1.5 text-xs"
                      >
                        <span className="truncate pr-2">
                          {f.name} ({(f.size / 1024 / 1024).toFixed(2)} MB)
                        </span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                          aria-label={`Remove ${f.name}`}
                          className="text-[var(--color-error-text)] p-1 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Add-ons & Safety */}
            <div className="card-surface p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold">2. Add-ons & Content Confirmation</h2>

              {[
                { label: 'Extra Characters', val: extraChars, set: setExtraChars },
                { label: 'Extra Backgrounds', val: extraBgs, set: setExtraBgs },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    {row.label} (+{formatMoney(addonFee, orderCurrency)} each)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => row.set((v) => Math.max(0, v - 1))}
                      disabled={row.val <= 0}
                      aria-label={`Decrease ${row.label}`}
                      className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{row.val}</span>
                    <button
                      type="button"
                      onClick={() =>
                        row.set((v) => Math.min(settings.max_addons_per_type, v + 1))
                      }
                      disabled={row.val >= settings.max_addons_per_type}
                      aria-label={`Increase ${row.label}`}
                      className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <label className="mt-3 flex items-start gap-3 rounded-lg border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3.5 text-xs sm:text-sm text-[var(--color-warning-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={noNsfwConfirmed}
                  onChange={(e) => setNoNsfwConfirmed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary-deep)]"
                />
                <span>
                  <ShieldAlert className="inline h-4 w-4 mr-1 -mt-0.5" aria-hidden="true" />
                  <strong>Required:</strong> I confirm this commission request contains{' '}
                  <strong>no NSFW or gore</strong> and follows the{' '}
                  <Link to="/terms" className="underline font-bold" target="_blank">
                    Commission Terms
                  </Link>
                  .
                </span>
              </label>
            </div>
          </div>

          {/* Summary & Payment Method */}
          <div className="lg:col-span-5 space-y-5">
            <div className="card-surface p-5 sm:p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">Order Summary</h2>
                <select
                  aria-label="Order currency"
                  value={orderCurrency}
                  onChange={(e) => setOrderCurrency(e.target.value as Currency)}
                  className="min-h-[38px] rounded-md border border-[var(--color-soft)] bg-white px-2.5 text-xs font-bold"
                >
                  <option value="PHP">PHP (₱)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>

              <div className="border-b border-[var(--color-soft)] pb-3">
                <p className="font-bold text-[var(--color-primary-deep)]">{product.title}</p>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  ~{product.turnaround_days} days turnaround · {product.included_revisions} revisions
                </p>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--color-ink-muted)]">Tier Base Price</span>
                  <span className="font-semibold">{formatMoney(basePrice, orderCurrency)}</span>
                </div>
                {extraChars > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--color-ink-muted)]">
                      Extra Characters × {extraChars}
                    </span>
                    <span>{formatMoney(extraChars * addonFee, orderCurrency)}</span>
                  </div>
                )}
                {extraBgs > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--color-ink-muted)]">
                      Extra Backgrounds × {extraBgs}
                    </span>
                    <span>{formatMoney(extraBgs * addonFee, orderCurrency)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[var(--color-soft)] flex justify-between font-bold">
                  <span>Order Total</span>
                  <span>{formatMoney(totalAmount, orderCurrency)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[var(--color-primary-deep)]">
                  <span>Deposit Due Now ({product.deposit_percent}%)</span>
                  <span>{formatMoney(depositAmount, orderCurrency)}</span>
                </div>
                <div className="flex justify-between text-xs text-[var(--color-ink-muted)]">
                  <span>Remaining Balance (after preview approval)</span>
                  <span>{formatMoney(balanceAmount, orderCurrency)}</span>
                </div>
              </div>

              {/* Payment Method (GCash hidden when USD per P-4) */}
              <div className="pt-2 space-y-2">
                <p className="text-sm font-bold">Payment Method</p>
                {orderCurrency === 'PHP' && (
                  <label className="flex items-center gap-3 rounded-lg border border-[var(--color-soft)] bg-white p-3 cursor-pointer">
                    <input
                      type="radio"
                      name="provider"
                      checked={provider === 'gcash'}
                      onChange={() => setProvider('gcash')}
                    />
                    <div>
                      <p className="text-sm font-bold">GCash (Simulated)</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">Available for PHP orders</p>
                    </div>
                  </label>
                )}
                <label className="flex items-center gap-3 rounded-lg border border-[var(--color-soft)] bg-white p-3 cursor-pointer">
                  <input
                    type="radio"
                    name="provider"
                    checked={provider === 'paypal'}
                    onChange={() => setProvider('paypal')}
                  />
                  <div>
                    <p className="text-sm font-bold">PayPal (Simulated)</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">Available for PHP and USD</p>
                  </div>
                </label>
              </div>

              {err && (
                <p className="text-sm font-semibold text-[var(--color-error-text)]">{err}</p>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Creating Order...'
                    : `Continue to Deposit (${formatMoney(depositAmount, orderCurrency)})`}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
