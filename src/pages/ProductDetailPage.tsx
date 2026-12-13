import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Minus,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';
import { StarRating, StarRatingInput } from '../components/StarRating';
import { useApp } from '../context/AppContext';
import { formatMoney } from '../lib/currency';
import { dataService } from '../services/dataService';
import type { Order } from '../types';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    user,
    currency,
    products,
    categories,
    tags,
    reviews,
    settings,
    capacity,
    myWaitlist,
    redirects,
    refreshAll,
  } = useApp();

  const [extraChars, setExtraChars] = useState(0);
  const [extraBgs, setExtraBgs] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [previewLightboxOpen, setPreviewLightboxOpen] = useState(false);
  const [waitlistMsg, setWaitlistMsg] = useState<string | null>(null);
  const [waitlistErr, setWaitlistErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [eligibleOrder, setEligibleOrder] = useState<Order | null>(null);
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revMsg, setRevMsg] = useState<string | null>(null);
  const [revErr, setRevErr] = useState<string | null>(null);

  const redirect = redirects.find((r) => r.entity_type === 'product' && r.old_slug === slug);
  if (redirect) {
    return <Navigate to={`/product/${redirect.new_slug}`} replace />;
  }

  const product = products.find((p) => p.slug === slug);
  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <SeoHead
          title="Commission Tier Not Found — Illustrative Insomniac"
          description="The requested commission tier could not be found."
          noindex
        />
        <h1 className="text-2xl font-extrabold">Commission tier not found</h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          This tier may have been archived or moved.
        </p>
        <Link to="/commissions" className="mt-6 btn-primary">
          Browse All Tiers
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.id === product.category_id);
  const productTags = tags.filter((t) => product.tag_ids?.includes(t.id));
  const tierReviews = useMemo(
    () => reviews.filter((r) => r.product_id === product.id && r.is_published),
    [reviews, product.id]
  );
  const avgRating =
    tierReviews.length > 0
      ? tierReviews.reduce((sum, r) => sum + r.rating, 0) / tierReviews.length
      : 0;

  useEffect(() => {
    if (!user) {
      setEligibleOrder(null);
      return;
    }
    dataService
      .getBuyerOrders(user.id)
      .then((orders) => {
        const completed = orders.find(
          (o) => o.product_id === product.id && o.status === 'completed'
        );
        setEligibleOrder(completed || null);
        if (completed) {
          const existing = tierReviews.find((r) => r.order_id === completed.id);
          if (existing) {
            setRevRating(existing.rating);
            setRevTitle(existing.title);
            setRevComment(existing.comment);
          }
        }
      })
      .catch(() => {});
  }, [user, product.id, tierReviews]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !eligibleOrder) return;
    setBusy(true);
    setRevErr(null);
    setRevMsg(null);
    try {
      await dataService.submitProductReview({
        productId: product.id,
        orderId: eligibleOrder.id,
        buyerId: user.id,
        buyerName: user.display_name,
        rating: revRating,
        title: revTitle,
        comment: revComment,
      });
      await refreshAll();
      setRevMsg('Thank you! Your rating and review are now live.');
    } catch (err) {
      setRevErr((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const related = products
    .filter((p) => p.id !== product.id && p.category_id === product.category_id)
    .slice(0, 3);

  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: 'cover',
            product_id: product.id,
            storage_path: product.cover_image_path || `placeholder:${product.title}`,
            alt_text: product.title,
            sort_order: 1,
          },
        ];

  const basePrice = currency === 'PHP' ? product.price_php : product.price_usd;
  const addonFee = currency === 'PHP' ? settings.addon_fee_php : settings.addon_fee_usd;
  const maxAddons = settings.max_addons_per_type;

  const totalAmount = basePrice + (extraChars + extraBgs) * addonFee;
  const depositAmount = Number(((totalAmount * product.deposit_percent) / 100).toFixed(2));
  const balanceAmount = Number((totalAmount - depositAmount).toFixed(2));

  const myActiveHold = myWaitlist.find((w) => w.status === 'notified');
  const myWaitingEntry = myWaitlist.find((w) => w.status === 'waiting');
  const canOrderNow = (capacity.commissions_open && !capacity.is_full) || Boolean(myActiveHold);

  const handleCommissionClick = () => {
    const targetUrl = `/checkout/brief?product=${encodeURIComponent(
      product.slug
    )}&chars=${extraChars}&bgs=${extraBgs}&currency=${currency}`;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(targetUrl)}`);
      return;
    }
    navigate(targetUrl);
  };

  const handleJoinWaitlist = async () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/product/${product.slug}`)}`);
      return;
    }
    setBusy(true);
    setWaitlistErr(null);
    setWaitlistMsg(null);
    try {
      await dataService.joinWaitlist(user.id, product.id);
      await refreshAll();
      setWaitlistMsg(
        'You are on the waitlist! When a slot opens, it will be held for you for 24 hours.'
      );
    } catch (err) {
      setWaitlistErr((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveWaitlist = async (entryId: string) => {
    setBusy(true);
    setWaitlistErr(null);
    try {
      await dataService.leaveWaitlist(entryId);
      await refreshAll();
      setWaitlistMsg('You left the waitlist.');
    } catch (err) {
      setWaitlistErr((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const faqs = useMemo(
    () => [
      {
        q: 'How do deposit and balance payments work?',
        a: `You pay a ${product.deposit_percent}% deposit upfront to lock your slot, and the remaining balance only after you approve the watermarked preview.`,
      },
      {
        q: 'What content is not accepted?',
        a: 'Illustrative Insomniac does not accept NSFW or gore commissions. Orders violating this rule will be declined.',
      },
      {
        q: 'How many revisions are included?',
        a: `This tier includes ${product.included_revisions} revisions during the sketch and preview check-ins.`,
      },
    ],
    [product]
  );

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      description: product.seo_description || product.short_description,
      category: category?.name,
      offers: {
        '@type': 'Offer',
        price: basePrice,
        priceCurrency: currency,
        availability: canOrderNow
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      },
      ...(tierReviews.length > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: avgRating.toFixed(1),
              reviewCount: tierReviews.length,
            },
          }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://illustrative-insomniac.netlify.app/' },
        ...(category
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: category.name,
                item: `https://illustrative-insomniac.netlify.app/category/${category.slug}`,
              },
            ]
          : []),
        {
          '@type': 'ListItem',
          position: category ? 3 : 2,
          name: product.title,
          item: `https://illustrative-insomniac.netlify.app/product/${product.slug}`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  return (
    <>
      <SeoHead
        title={product.seo_title || `${product.title} — Illustrative Insomniac`}
        description={product.seo_description || product.short_description}
        canonicalPath={`/product/${product.slug}`}
        ogType="product"
        jsonLd={jsonLd}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 pb-28 lg:pb-12">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[var(--color-ink-muted)]">
          <Link to="/" className="hover:underline text-[var(--color-primary-deep)]">
            Home
          </Link>{' '}
          /{' '}
          {category && (
            <>
              <Link
                to={`/category/${category.slug}`}
                className="hover:underline text-[var(--color-primary-deep)]"
              >
                {category.name}
              </Link>{' '}
              /{' '}
            </>
          )}
          <span>{product.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Gallery Column */}
          <div className="lg:col-span-6 space-y-3">
            <div className="relative">
              <ArtworkFrame
                src={gallery[selectedImageIdx]?.storage_path}
                alt={gallery[selectedImageIdx]?.alt_text || product.title}
                label={product.title}
                aspect="4/3"
                priority
                watermarked
              />
              <button
                type="button"
                onClick={() => setPreviewLightboxOpen(true)}
                className="mt-2.5 btn-secondary w-full text-xs"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Inspect Client Sample Preview (Watermarked)</span>
              </button>
            </div>
            {gallery.length > 1 && (
              <div className="grid grid-cols-4 gap-2.5">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View gallery image ${idx + 1}`}
                    className={`rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-[var(--color-primary-deep)]'
                        : 'border-transparent hover:border-[var(--color-soft)]'
                    }`}
                  >
                    <ArtworkFrame
                      src={img.storage_path}
                      alt={img.alt_text || `${product.title} thumbnail ${idx + 1}`}
                      aspect="4/3"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Configurator Column */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {category && (
                  <Link
                    to={`/category/${category.slug}`}
                    className="chip-soft rounded-full px-3 py-1 text-xs font-bold"
                  >
                    {category.name}
                  </Link>
                )}
                {productTags.map((t) => (
                  <Link
                    key={t.id}
                    to={`/tag/${t.slug}`}
                    className="rounded-full bg-white border border-[var(--color-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-ink)]"
                  >
                    #{t.name}
                  </Link>
                ))}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
                {product.title}
              </h1>
              <div className="mt-2">
                <StarRating rating={avgRating} count={tierReviews.length} size="md" />
              </div>
              <p className="mt-2 text-base text-[var(--color-ink-muted)] leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Key Tier Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="card-surface p-3.5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Base Tier</p>
                <p className="mt-1 text-lg sm:text-xl font-extrabold text-[var(--color-primary-deep)]">
                  {formatMoney(basePrice, currency)}
                </p>
              </div>
              <div className="card-surface p-3.5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                  Turnaround
                </p>
                <p className="mt-1 text-lg sm:text-xl font-extrabold text-[var(--color-ink)]">
                  ~{product.turnaround_days} days
                </p>
              </div>
              <div className="card-surface p-3.5">
                <p className="text-xs font-semibold text-[var(--color-ink-muted)] flex items-center gap-1">
                  <RefreshCw className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                  Revisions
                </p>
                <p className="mt-1 text-lg sm:text-xl font-extrabold text-[var(--color-ink)]">
                  {product.included_revisions} included
                </p>
              </div>
            </div>

            {/* Add-ons Calculator */}
            <div className="card-surface p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--color-ink)]">
                  Optional Add-ons
                </h2>
                <span className="text-xs font-semibold text-[var(--color-primary-deep)]">
                  +{formatMoney(addonFee, currency)} each · Max {maxAddons}
                </span>
              </div>

              {[
                {
                  label: 'Extra Characters',
                  value: extraChars,
                  setter: setExtraChars,
                },
                {
                  label: 'Extra Backgrounds',
                  value: extraBgs,
                  setter: setExtraBgs,
                },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">{row.label}</p>
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {formatMoney(addonFee, currency)} per unit
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease ${row.label}`}
                      disabled={row.value <= 0}
                      onClick={() => row.setter((v) => Math.max(0, v - 1))}
                      className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{row.value}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${row.label}`}
                      disabled={row.value >= maxAddons}
                      onClick={() => row.setter((v) => Math.min(maxAddons, v + 1))}
                      className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-[var(--color-soft)] space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--color-ink-muted)]">Estimated Total</span>
                  <span className="font-extrabold text-[var(--color-ink)]">
                    {formatMoney(totalAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--color-ink-muted)]">
                    Deposit Due Now ({product.deposit_percent}%)
                  </span>
                  <span className="font-bold text-[var(--color-primary-deep)]">
                    {formatMoney(depositAmount, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[var(--color-ink-muted)]">
                  <span>Balance Due After Preview Approval</span>
                  <span>{formatMoney(balanceAmount, currency)}</span>
                </div>
              </div>
            </div>

            {/* Content Rule Notice */}
            <div className="rounded-[var(--radius-md)] border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-4 flex items-start gap-3 text-xs sm:text-sm text-[var(--color-warning-text)]">
              <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Content Guidelines:</strong> No NSFW or gore commissions. Orders violating these guidelines will be declined.
                {product.terms && <p className="mt-1">{product.terms}</p>}
              </div>
            </div>

            {/* Availability / Waitlist / Primary CTA */}
            <div className="space-y-3">
              {canOrderNow ? (
                <button
                  type="button"
                  onClick={handleCommissionClick}
                  className="btn-primary w-full text-base"
                >
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {myActiveHold
                      ? `Claim Your Held Slot — ${formatMoney(depositAmount, currency)} Deposit`
                      : `Commission this — ${formatMoney(depositAmount, currency)} Deposit`}
                  </span>
                </button>
              ) : !capacity.commissions_open ? (
                <div className="card-surface p-4 border-[var(--color-warning-border)] bg-[var(--color-warning-bg)]/60">
                  <p className="text-sm font-bold text-[var(--color-warning-text)]">
                    Commissions are currently closed.
                  </p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Browsing remains open. Check back soon or contact the artist for updates.
                  </p>
                </div>
              ) : (
                <div className="card-surface p-5 space-y-3">
                  <div className="flex items-start gap-2.5 text-[var(--color-warning-text)]">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-bold">Commissions are full, check back soon</p>
                      <p className="text-xs text-[var(--color-ink-muted)]">
                        {capacity.active_count} of {capacity.max_active_commissions} active commission slots are filled.
                      </p>
                    </div>
                  </div>

                  {myWaitingEntry ? (
                    <div className="rounded-lg bg-[var(--color-info-bg)] border border-[var(--color-info-border)] p-3 flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-[var(--color-info-text)] flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        You are on the waitlist!
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleLeaveWaitlist(myWaitingEntry.id)}
                        className="text-xs font-bold text-[var(--color-error-text)] hover:underline cursor-pointer"
                      >
                        Leave waitlist
                      </button>
                    </div>
                  ) : capacity.waitlist_full ? (
                    <p className="text-xs font-semibold text-[var(--color-ink-muted)]">
                      The waitlist is currently full ({capacity.waitlist_count}/{capacity.max_waitlist_size}).
                    </p>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleJoinWaitlist}
                      className="btn-secondary w-full"
                    >
                      {user
                        ? `Join Waitlist (${capacity.waitlist_count}/${capacity.max_waitlist_size} spots used)`
                        : 'Log in to Join Waitlist'}
                    </button>
                  )}

                  {waitlistMsg && (
                    <p className="text-xs font-semibold text-[var(--color-success-text)]">{waitlistMsg}</p>
                  )}
                  {waitlistErr && (
                    <p className="text-xs font-semibold text-[var(--color-error-text)]">{waitlistErr}</p>
                  )}
                </div>
              )}

              <p className="text-xs text-[var(--color-ink-muted)] text-center">
                Payment options: {currency === 'PHP' ? 'GCash or PayPal' : 'PayPal (switch to PHP for GCash)'} · Demo mode active
              </p>
            </div>
          </div>
        </div>

        {/* Client Ratings & Reviews */}
        <section className="mt-14 space-y-6" aria-labelledby="reviews-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 id="reviews-heading" className="text-2xl font-extrabold text-[var(--color-ink)]">
                Client Ratings &amp; Reviews
              </h2>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Verified feedback from buyers who commissioned this tier.
              </p>
            </div>
            <StarRating rating={avgRating} count={tierReviews.length} size="md" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Rating Breakdown */}
            <div className="lg:col-span-4 card-surface p-5 space-y-3 self-start">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-[var(--color-primary-deep)]">
                  {tierReviews.length > 0 ? avgRating.toFixed(1) : '—'}
                </span>
                <span className="text-xs text-[var(--color-ink-muted)]">
                  out of 5 ({tierReviews.length} review{tierReviews.length === 1 ? '' : 's'})
                </span>
              </div>
              <div className="space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const cnt = tierReviews.filter((r) => r.rating === star).length;
                  const pct = tierReviews.length > 0 ? Math.round((cnt / tierReviews.length) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-xs">
                      <span className="w-8 font-semibold">{star} ★</span>
                      <div className="flex-1 h-2.5 rounded-full bg-[var(--color-soft-tint)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--color-primary)] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-[var(--color-ink-muted)]">{cnt}</span>
                    </div>
                  );
                })}
              </div>

              {eligibleOrder && (
                <form onSubmit={handleReviewSubmit} className="pt-4 border-t border-[var(--color-soft)] space-y-3">
                  <p className="text-sm font-bold text-[var(--color-primary-deep)]">
                    Rate Your Completed Order ({eligibleOrder.order_number})
                  </p>
                  <StarRatingInput value={revRating} onChange={setRevRating} />
                  <input
                    type="text"
                    required
                    placeholder="Short headline"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Share how the preview, revisions, and final art turned out..."
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    className="w-full rounded-lg border border-[var(--color-soft)] bg-white p-2.5 text-sm"
                  />
                  {revErr && <p className="text-xs font-semibold text-[var(--color-error-text)]">{revErr}</p>}
                  {revMsg && <p className="text-xs font-semibold text-[var(--color-success-text)]">{revMsg}</p>}
                  <button type="submit" disabled={busy} className="btn-primary w-full text-xs">
                    Submit Rating
                  </button>
                </form>
              )}
            </div>

            {/* Review Cards */}
            <div className="lg:col-span-8 space-y-3">
              {tierReviews.length === 0 ? (
                <div className="card-surface p-6 text-sm text-[var(--color-ink-muted)]">
                  No reviews yet for this tier. Complete a commission to be the first to rate it!
                </div>
              ) : (
                tierReviews.map((rev) => (
                  <article key={rev.id} className="card-surface p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StarRating rating={rev.rating} />
                      <span className="text-xs text-[var(--color-ink-muted)]">
                        {rev.buyer_name || 'Verified Buyer'} ·{' '}
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {rev.title && (
                      <h3 className="text-sm font-bold text-[var(--color-ink)]">{rev.title}</h3>
                    )}
                    <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                      {rev.comment}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Tier FAQ */}
        <section className="mt-14">
          <h2 className="text-2xl font-extrabold text-[var(--color-ink)] mb-4">
            Tier Questions & Terms
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {faqs.map((item) => (
              <div key={item.q} className="card-surface p-5">
                <h3 className="text-sm font-bold text-[var(--color-primary-deep)]">{item.q}</h3>
                <p className="mt-2 text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-extrabold text-[var(--color-ink)] mb-5">
              Related Commission Tiers
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Client Sample Preview Lightbox Modal */}
      {previewLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Client preview for ${product.title}`}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--color-bg)] p-4 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--color-ink)]">
                  {product.title} — Client Sample Preview
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)]">
                  Watermarked low-resolution preview showing tier finish &amp; framing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewLightboxOpen(false)}
                aria-label="Close preview modal"
                className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ArtworkFrame
              src={gallery[selectedImageIdx]?.storage_path}
              alt={gallery[selectedImageIdx]?.alt_text || product.title}
              label={product.title}
              aspect="4/3"
              watermarked
            />
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom "Commission this" Bar (Section 7.4) */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-[var(--color-soft)] bg-white/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div>
          <p className="text-xs text-[var(--color-ink-muted)]">Deposit ({product.deposit_percent}%)</p>
          <p className="text-base font-extrabold text-[var(--color-primary-deep)]">
            {formatMoney(depositAmount, currency)}
          </p>
        </div>
        {canOrderNow ? (
          <button
            type="button"
            onClick={handleCommissionClick}
            className="btn-primary text-sm px-5"
          >
            Commission this
          </button>
        ) : (
          <button
            type="button"
            disabled={capacity.waitlist_full || !capacity.commissions_open || busy}
            onClick={handleJoinWaitlist}
            className="btn-secondary text-sm px-4"
          >
            {capacity.commissions_open ? 'Join Waitlist' : 'Closed'}
          </button>
        )}
      </div>
    </>
  );
}
