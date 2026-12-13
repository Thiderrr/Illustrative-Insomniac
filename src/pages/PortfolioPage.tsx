import React from 'react';
import { Link } from 'react-router-dom';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';

export function PortfolioPage() {
  const { portfolioItems, products } = useApp();

  return (
    <>
      <SeoHead
        title="Portfolio Gallery — Illustrative Insomniac"
        description="Explore completed artwork samples from Illustrative Insomniac, each linked to its corresponding commission tier."
        canonicalPath="/portfolio"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:py-12">
        <div className="max-w-2xl mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
            Portfolio Gallery
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[var(--color-ink-muted)]">
            Completed commission studies and sample works. Click any linked tier to view pricing and availability.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {portfolioItems.map((item) => {
            const tier = products.find((p) => p.id === item.product_id);
            return (
              <article key={item.id} className="card-surface p-4 flex flex-col">
                <ArtworkFrame
                  src={item.image_path}
                  alt={item.alt_text || item.title}
                  label={item.title}
                  aspect="4/3"
                />
                <div className="pt-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[var(--color-ink)]">{item.title}</h2>
                    <p className="mt-1 text-sm text-[var(--color-ink-muted)]">{item.description}</p>
                  </div>
                  {tier && (
                    <div className="mt-4 pt-3 border-t border-[var(--color-soft)] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                        Tier: {tier.title}
                      </span>
                      <Link
                        to={`/product/${tier.slug}`}
                        className="text-xs font-bold text-[var(--color-primary-deep)] hover:underline"
                      >
                        Commission similar →
                      </Link>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}
