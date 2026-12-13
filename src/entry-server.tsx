import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import {
  renderSeoTagsToHtml,
  SeoCollectorContext,
  type SeoCollector,
} from './components/SeoHead';
import type { CatalogSnapshot } from './context/AppContext';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PORTFOLIO,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_TAGS,
} from './data/seed';

export const SEED_CATALOG: CatalogSnapshot = {
  categories: SEED_CATEGORIES,
  tags: SEED_TAGS,
  products: SEED_PRODUCTS.filter((p) => p.status === 'published'),
  reviews: SEED_REVIEWS,
  portfolioItems: SEED_PORTFOLIO.filter((i) => i.is_published),
  settings: DEFAULT_SITE_SETTINGS,
  redirects: [],
};

export function render(url: string, initialCatalog: CatalogSnapshot, siteUrl?: string) {
  const collector: SeoCollector = { current: null };

  const html = renderToString(
    <SeoCollectorContext.Provider value={collector}>
      <StaticRouter location={url}>
        <App initialCatalog={initialCatalog} />
      </StaticRouter>
    </SeoCollectorContext.Provider>
  );

  const head = renderSeoTagsToHtml(collector.current, siteUrl);
  return { html, head };
}
