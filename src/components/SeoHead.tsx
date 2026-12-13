import React, { createContext, useContext, useEffect } from 'react';

export interface SeoData {
  title: string;
  description: string;
  canonicalPath?: string;
  noindex?: boolean;
  ogType?: 'website' | 'product';
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export interface SeoCollector {
  current: SeoData | null;
}

export const SeoCollectorContext = createContext<SeoCollector | null>(null);

const SITE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  'https://illustrative-insomniac.netlify.app';

export function SeoHead({
  title,
  description,
  canonicalPath,
  noindex = false,
  ogType = 'website',
  jsonLd,
}: SeoData) {
  const collector = useContext(SeoCollectorContext);

  if (collector) {
    collector.current = {
      title,
      description,
      canonicalPath,
      noindex,
      ogType,
      jsonLd,
    };
  }

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = title;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', ogType);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    if (canonicalPath) {
      const url = `${SITE_URL.replace(/\/$/, '')}${canonicalPath}`;
      setMeta('property', 'og:url', url);
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = url;
    }

    document
      .querySelectorAll('script[data-ii-jsonld="true"]')
      .forEach((n) => n.remove());

    if (jsonLd) {
      const list = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      list.forEach((item) => {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-ii-jsonld', 'true');
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      });
    }
  }, [title, description, canonicalPath, noindex, ogType, jsonLd]);

  return null;
}

export function renderSeoTagsToHtml(seo: SeoData | null, siteUrl = SITE_URL): string {
  if (!seo) return '';
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const canonical = seo.canonicalPath
    ? `${siteUrl.replace(/\/$/, '')}${seo.canonicalPath}`
    : siteUrl;

  const lines = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${seo.noindex ? 'noindex, nofollow' : 'index, follow'}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:type" content="${seo.ogType || 'website'}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
  ];

  if (seo.jsonLd) {
    const list = Array.isArray(seo.jsonLd) ? seo.jsonLd : [seo.jsonLd];
    list.forEach((item) => {
      lines.push(
        `<script type="application/ld+json" data-ii-jsonld="true">${JSON.stringify(item)}</script>`
      );
    });
  }

  return lines.join('\n    ');
}
