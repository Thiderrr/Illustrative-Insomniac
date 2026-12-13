import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, RefreshCw } from 'lucide-react';
import { formatMoney } from '../lib/currency';
import { useApp } from '../context/AppContext';
import type { Product } from '../types';
import { ArtworkFrame } from './ArtworkFrame';
import { StarRating } from './StarRating';

export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const { currency, categories, tags, reviews } = useApp();
  const category = categories.find((c) => c.id === product.category_id);
  const productTags = tags.filter((t) => product.tag_ids?.includes(t.id));
  const tierReviews = reviews.filter((r) => r.product_id === product.id && r.is_published);
  const avgRating =
    tierReviews.length > 0
      ? tierReviews.reduce((sum, r) => sum + r.rating, 0) / tierReviews.length
      : 0;
  const price = currency === 'PHP' ? product.price_php : product.price_usd;

  return (
    <article className="group card-surface flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-hover)]">
      <Link to={`/product/${product.slug}`} className="block p-3 pb-0">
        <ArtworkFrame
          src={product.cover_image_path}
          alt={product.title}
          label={product.title}
          aspect="4/3"
          priority={priority}
        />
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          {category ? (
            <Link
              to={`/category/${category.slug}`}
              className="chip-soft rounded-full px-2.5 py-0.5 text-xs font-semibold hover:bg-[var(--color-soft)] transition-colors"
            >
              {category.name}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-base font-bold text-[var(--color-primary-deep)]">
            {formatMoney(price, currency)}
          </span>
        </div>

        <h3 className="text-lg font-bold text-[var(--color-ink)] leading-snug">
          <Link
            to={`/product/${product.slug}`}
            className="hover:text-[var(--color-primary-deep)] transition-colors"
          >
            {product.title}
          </Link>
        </h3>

        <p className="mt-1.5 text-sm text-[var(--color-ink-muted)] line-clamp-2 flex-1">
          {product.short_description}
        </p>

        <div className="mt-2.5">
          <StarRating rating={avgRating} count={tierReviews.length} />
        </div>

        {productTags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {productTags.slice(0, 3).map((tag) => (
              <Link
                key={tag.id}
                to={`/tag/${tag.slug}`}
                className="rounded-md bg-[var(--color-surface-subtle)] border border-[var(--color-soft)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-primary)]"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-[var(--color-soft)]/60 flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            ~{product.turnaround_days} days
          </span>
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            {product.included_revisions} revisions
          </span>
          <span className="font-semibold text-[var(--color-primary-deep)]">
            {product.deposit_percent}% deposit
          </span>
        </div>
      </div>
    </article>
  );
}
