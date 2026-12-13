import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  CreditCard,
  FileCheck2,
  Palette,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';

export function HomePage() {
  const { products, categories, portfolioItems, capacity, currency } = useApp();
  const featuredTiers = products.filter((p) => p.featured).slice(0, 4);
  const displayTiers = featuredTiers.length > 0 ? featuredTiers : products.slice(0, 4);

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Illustrative Insomniac',
    description:
      'Fixed-price custom digital art commissions in PHP and USD with milestone previews.',
    url: 'https://illustrative-insomniac.netlify.app',
  };

  return (
    <>
      <SeoHead
        title="Illustrative Insomniac — Custom Art Commissions (PHP & USD)"
        description="Fixed-price digital art commissions by Illustrative Insomniac. Browse sketch, flat color, and full render tiers, pay a 50% deposit, and receive high-res final art."
        canonicalPath="/"
        jsonLd={orgJsonLd}
      />

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-12 sm:pt-16 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full chip-soft px-3.5 py-1.5 text-xs sm:text-sm font-semibold">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {capacity.is_full
                  ? `Queue Full (${capacity.active_count}/${capacity.max_active_commissions} active) · Waitlist Available`
                  : `${capacity.max_active_commissions - capacity.active_count} of ${capacity.max_active_commissions} Commission Slots Open`}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] text-[var(--color-ink)]">
              Fixed-price custom art commissions, crafted with{' '}
              <span className="text-[var(--color-primary-deep)]">zero guesswork</span>.
            </h1>

            <p className="text-base sm:text-lg text-[var(--color-ink-muted)] max-w-2xl leading-relaxed">
              Pick a transparent tier in <strong>{currency}</strong>, share your character brief and references, pay a 50% deposit, and approve a watermarked preview before unlocking final high-resolution files.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link to="/commissions" className="btn-primary">
                <span>Browse Commission Tiers</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/portfolio" className="btn-secondary">
                View Portfolio
              </Link>
            </div>

            <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[var(--color-ink-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                Strictly SFW (no NSFW/gore)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                GCash (PHP) & PayPal (PHP/USD)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
                Milestone preview before balance
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface p-4 sm:p-5">
              <ArtworkFrame
                label="Illustrative Insomniac — Featured Showcase"
                alt="Featured commission showcase artwork placeholder"
                aspect="4/3"
                priority
              />
              <div className="mt-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[var(--color-ink)]">
                    Transparent Queue Limit
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Max {capacity.max_active_commissions} active commissions at once for fast, focused delivery.
                  </p>
                </div>
                <Link
                  to="/commissions"
                  className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline whitespace-nowrap"
                >
                  Explore tiers →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="card-surface p-5 hover:border-[var(--color-primary)] transition-colors flex flex-col justify-between"
            >
              <div>
                <h2 className="text-lg font-bold text-[var(--color-primary-deep)]">
                  {cat.name}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--color-ink-muted)]">
                  {cat.description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--color-primary)]">
                Browse {cat.name} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Tiers */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)]">
              Featured Commission Tiers
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[var(--color-ink-muted)]">
              Fixed pricing in {currency} with optional extra character and background add-ons.
            </p>
          </div>
          <Link
            to="/commissions"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary-deep)] hover:underline"
          >
            View all tiers <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayTiers.map((product, idx) => (
            <ProductCard key={product.id} product={product} priority={idx < 2} />
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-[var(--color-soft-tint)]/60 border-y border-[var(--color-soft)] py-14">
        <div className="mx-auto max-w-7xl px-4">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)]">
              How Commissions Work
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-[var(--color-ink-muted)]">
              A clear 4-step workflow from brief submission to final high-resolution download.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                title: 'Pick a Tier & Add-ons',
                desc: 'Choose a sketch, flat color, or full render tier and add up to 3 extra characters or backgrounds.',
                icon: <Palette className="h-5 w-5" aria-hidden="true" />,
              },
              {
                step: '02',
                title: 'Submit Brief & Deposit',
                desc: 'Upload up to 5 reference images and pay your deposit via GCash (PHP) or PayPal.',
                icon: <CreditCard className="h-5 w-5" aria-hidden="true" />,
              },
              {
                step: '03',
                title: 'Review Preview',
                desc: 'Follow progress on your order timeline, request included revisions, and approve the watermarked preview.',
                icon: <FileCheck2 className="h-5 w-5" aria-hidden="true" />,
              },
              {
                step: '04',
                title: 'Pay Balance & Download',
                desc: 'Once approved, settle the remaining balance to unlock signed links for your final high-res files.',
                icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
              },
            ].map((item) => (
              <div key={item.step} className="card-surface p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--color-soft-tint)] text-[var(--color-primary-deep)]">
                    {item.icon}
                  </span>
                  <span className="text-xs font-extrabold text-[var(--color-primary)]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[var(--color-ink)]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Work */}
      <section className="mx-auto max-w-7xl px-4 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)]">
              Featured Work
            </h2>
            <p className="mt-1 text-sm sm:text-base text-[var(--color-ink-muted)]">
              Recent sample pieces linked to their matching commission tiers.
            </p>
          </div>
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary-deep)] hover:underline"
          >
            Full portfolio <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {portfolioItems.slice(0, 4).map((item) => {
            const linkedTier = products.find((p) => p.id === item.product_id);
            return (
              <div key={item.id} className="card-surface p-3 flex flex-col">
                <ArtworkFrame
                  src={item.image_path}
                  alt={item.alt_text}
                  label={item.title}
                  aspect="1/1"
                />
                <div className="p-2 pt-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--color-ink)]">{item.title}</h3>
                    <p className="mt-1 text-xs text-[var(--color-ink-muted)]">{item.description}</p>
                  </div>
                  {linkedTier && (
                    <Link
                      to={`/product/${linkedTier.slug}`}
                      className="mt-3 text-xs font-bold text-[var(--color-primary-deep)] hover:underline"
                    >
                      Tier: {linkedTier.title} →
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-8">
        <div className="rounded-[var(--radius-xl)] bg-[var(--color-primary-deep)] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Ready to bring your character or scene to life?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-soft)]">
              Start by selecting a tier and reviewing estimated turnaround, revisions, and deposit terms.
            </p>
          </div>
          <Link
            to="/commissions"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[var(--radius-md)] bg-[var(--color-bg)] text-[var(--color-primary-deep)] font-bold hover:bg-white transition-colors shrink-0"
          >
            <span>Start a Commission</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}
