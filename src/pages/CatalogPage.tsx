import React, { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';

const PAGE_SIZE = 8;

export function CatalogPage({ mode }: { mode: 'all' | 'category' | 'tag' }) {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, tags, products, redirects, currency } = useApp();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Check slug redirect if category or tag slug changed
  if (mode === 'category' && slug) {
    const redirect = redirects.find((r) => r.entity_type === 'category' && r.old_slug === slug);
    if (redirect) return <Navigate to={`/category/${redirect.new_slug}`} replace />;
  }
  if (mode === 'tag' && slug) {
    const redirect = redirects.find((r) => r.entity_type === 'tag' && r.old_slug === slug);
    if (redirect) return <Navigate to={`/tag/${redirect.new_slug}`} replace />;
  }

  const activeCategory =
    mode === 'category' && slug
      ? categories.find((c) => c.slug === slug)
      : categories.find((c) => c.slug === searchParams.get('category'));

  const activeTagFromRoute = mode === 'tag' && slug ? tags.find((t) => t.slug === slug) : undefined;
  const queryTags = (searchParams.get('tags') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const selectedTagSlugs = useMemo(() => {
    const set = new Set(queryTags);
    if (activeTagFromRoute) set.add(activeTagFromRoute.slug);
    return Array.from(set);
  }, [queryTags, activeTagFromRoute]);

  const sort = searchParams.get('sort') || 'newest';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (activeCategory) {
      list = list.filter((p) => p.category_id === activeCategory.id);
    }

    if (selectedTagSlugs.length > 0) {
      const selectedTagIds = tags
        .filter((t) => selectedTagSlugs.includes(t.slug))
        .map((t) => t.id);
      list = list.filter((p) =>
        selectedTagIds.every((tid) => p.tag_ids?.includes(tid))
      );
    }

    list.sort((a, b) => {
      const priceA = currency === 'PHP' ? a.price_php : a.price_usd;
      const priceB = currency === 'PHP' ? b.price_php : b.price_usd;
      if (sort === 'price_asc') return priceA - priceB;
      if (sort === 'price_desc') return priceB - priceA;
      return b.created_at.localeCompare(a.created_at);
    });

    return list;
  }, [products, activeCategory, selectedTagSlugs, tags, sort, currency]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleTagFilter = (tagSlug: string) => {
    const next = new Set(queryTags);
    if (next.has(tagSlug)) next.delete(tagSlug);
    else next.add(tagSlug);
    const params = new URLSearchParams(searchParams);
    if (next.size > 0) params.set('tags', Array.from(next).join(','));
    else params.delete('tags');
    params.delete('page');
    setSearchParams(params);
  };

  const setCategoryFilter = (catSlug: string | null) => {
    const params = new URLSearchParams(searchParams);
    if (catSlug) params.set('category', catSlug);
    else params.delete('category');
    params.delete('page');
    setSearchParams(params);
  };

  const setSortOrder = (nextSort: string) => {
    const params = new URLSearchParams(searchParams);
    params.set('sort', nextSort);
    params.delete('page');
    setSearchParams(params);
  };

  const pageTitle =
    mode === 'category' && activeCategory
      ? activeCategory.seo_title || `${activeCategory.name} Commissions — Illustrative Insomniac`
      : mode === 'tag' && activeTagFromRoute
      ? `${activeTagFromRoute.name} Art Commissions — Illustrative Insomniac`
      : 'Commission Tiers & Pricing — Illustrative Insomniac';

  const pageDescription =
    mode === 'category' && activeCategory
      ? activeCategory.seo_description || activeCategory.description
      : mode === 'tag' && activeTagFromRoute
      ? `Browse fixed-price ${activeTagFromRoute.name} digital art commissions in PHP or USD.`
      : 'Browse all fixed-price art commission tiers by category, style tag, and price.';

  const heading =
    mode === 'category' && activeCategory
      ? activeCategory.name
      : mode === 'tag' && activeTagFromRoute
      ? `#${activeTagFromRoute.name} Commissions`
      : 'Commission Tiers';

  const canonicalPath =
    mode === 'category' && slug
      ? `/category/${slug}`
      : mode === 'tag' && slug
      ? `/tag/${slug}`
      : '/commissions';

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://illustrative-insomniac.netlify.app/' },
      { '@type': 'ListItem', position: 2, name: heading, item: `https://illustrative-insomniac.netlify.app${canonicalPath}` },
    ],
  };

  const FilterPanel = () => (
    <div className="space-y-6">
      {mode === 'all' && (
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
            Category
          </h2>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className={`min-h-[44px] px-3 rounded-lg text-left text-sm font-semibold cursor-pointer ${
                !activeCategory
                  ? 'bg-[var(--color-primary-deep)] text-white'
                  : 'bg-white border border-[var(--color-soft)] text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)]'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.slug)}
                className={`min-h-[44px] px-3 rounded-lg text-left text-sm font-semibold cursor-pointer ${
                  activeCategory?.id === c.id
                    ? 'bg-[var(--color-primary-deep)] text-white'
                    : 'bg-white border border-[var(--color-soft)] text-[var(--color-ink)] hover:bg-[var(--color-soft-tint)]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
          Filter by Tags
        </h2>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => {
            const active = selectedTagSlugs.includes(t.slug);
            const locked = activeTagFromRoute?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                disabled={locked}
                onClick={() => toggleTagFilter(t.slug)}
                className={`min-h-[40px] px-3 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                    : 'bg-white text-[var(--color-ink)] border-[var(--color-soft)] hover:border-[var(--color-primary)]'
                }`}
              >
                #{t.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
          Browse Pages
        </h2>
        <ul className="space-y-1.5 text-sm">
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                to={`/category/${c.slug}`}
                className="text-[var(--color-primary-deep)] font-medium hover:underline"
              >
                /category/{c.slug}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <>
      <SeoHead
        title={pageTitle}
        description={pageDescription}
        canonicalPath={canonicalPath}
        jsonLd={breadcrumbJsonLd}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-[var(--color-ink-muted)]">
          <Link to="/" className="hover:underline text-[var(--color-primary-deep)]">
            Home
          </Link>{' '}
          /{' '}
          {mode !== 'all' && (
            <>
              <Link to="/commissions" className="hover:underline text-[var(--color-primary-deep)]">
                Commissions
              </Link>{' '}
              /{' '}
            </>
          )}
          <span>{heading}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
              {heading}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[var(--color-ink-muted)] max-w-2xl">
              {pageDescription}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden btn-secondary text-sm"
            >
              <Filter className="h-4 w-4" aria-hidden="true" />
              Filters
            </button>

            <label className="inline-flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(e) => setSortOrder(e.target.value)}
                className="min-h-[44px] rounded-lg border border-[var(--color-soft)] bg-white px-3 text-sm font-semibold text-[var(--color-ink)]"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="card-surface p-5 sticky top-24">
              <FilterPanel />
            </div>
          </aside>

          <div className="lg:col-span-9">
            {pagedProducts.length === 0 ? (
              <div className="card-surface p-10 text-center">
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  No commission tiers match your filters.
                </p>
                <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                  Try clearing some tags or switching back to all categories.
                </p>
                <Link to="/commissions" className="mt-4 btn-primary">
                  Reset Filters
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {pagedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.set('page', String(num));
                      setSearchParams(next);
                    }}
                    className={`touch-target rounded-lg px-3.5 text-sm font-bold cursor-pointer ${
                      page === num
                        ? 'bg-[var(--color-primary-deep)] text-white'
                        : 'bg-white border border-[var(--color-soft)] text-[var(--color-ink)]'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer (Section 7.4) */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter commissions"
          className="fixed inset-0 z-50 bg-black/40 flex items-end lg:hidden"
        >
          <div className="w-full max-h-[85vh] overflow-y-auto rounded-t-2xl bg-[var(--color-bg)] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[var(--color-ink)]">Filter Tiers</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--color-soft)] bg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 btn-primary w-full"
            >
              Show {filteredProducts.length} Result{filteredProducts.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
