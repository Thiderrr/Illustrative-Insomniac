import React from 'react';
import { Star } from 'lucide-react';

export function StarRating({
  rating,
  count,
  size = 'sm',
}: {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
}) {
  const iconClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const rounded = Math.round(rating * 10) / 10;

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={`Rated ${rounded} out of 5 stars${typeof count === 'number' ? ` from ${count} reviews` : ''}`}
    >
      <div className="flex items-center gap-0.5 text-[#D97706]" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= Math.round(rating);
          return (
            <Star
              key={star}
              className={`${iconClass} ${filled ? 'fill-[#F59E0B] text-[#D97706]' : 'text-[var(--color-soft)]'}`}
            />
          );
        })}
      </div>
      <span className="text-xs font-bold text-[var(--color-ink)]">
        {count === 0 ? 'No ratings yet' : rounded.toFixed(1)}
      </span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs text-[var(--color-ink-muted)]">({count})</span>
      )}
    </div>
  );
}

export function StarRatingInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Select star rating" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            onClick={() => onChange(star)}
            className="touch-target inline-flex items-center justify-center rounded-lg hover:bg-[var(--color-soft-tint)] cursor-pointer transition-colors"
          >
            <Star
              className={`h-6 w-6 ${
                active ? 'fill-[#F59E0B] text-[#D97706]' : 'text-[var(--color-soft)]'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
