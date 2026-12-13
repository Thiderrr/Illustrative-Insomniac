import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const distDir = path.resolve(process.cwd(), 'dist');
const ssrEntryPath = path.resolve(process.cwd(), 'dist-ssr/entry-server.js');
const siteUrl = (process.env.VITE_SITE_URL || 'https://illustrative-insomniac.netlify.app').replace(
  /\/$/,
  ''
);

async function loadCatalogForBuild(seedCatalog) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return seedCatalog;
  }

  try {
    const supabase = createClient(url, key);
    const [catRes, tagRes, prodRes, imgRes, ptRes, portRes, redRes] = await Promise.all([
      supabase.from('categories').select('*').order('sort_order', { ascending: true }),
      supabase.from('tags').select('*').order('name', { ascending: true }),
      supabase.from('products').select('*').eq('status', 'published'),
      supabase.from('product_images').select('*').order('sort_order', { ascending: true }),
      supabase.from('product_tags').select('*'),
      supabase.from('portfolio_items').select('*').eq('is_published', true),
      supabase.from('slug_redirects').select('*'),
    ]);

    const imagesByProd = new Map();
    (imgRes.data || []).forEach((img) => {
      const arr = imagesByProd.get(img.product_id) || [];
      arr.push(img);
      imagesByProd.set(img.product_id, arr);
    });

    const tagsByProd = new Map();
    (ptRes.data || []).forEach((pt) => {
      const arr = tagsByProd.get(pt.product_id) || [];
      arr.push(pt.tag_id);
      tagsByProd.set(pt.product_id, arr);
    });

    const products = (prodRes.data || []).map((p) => ({
      ...p,
      price_php: Number(p.price_php),
      price_usd: Number(p.price_usd),
      images: imagesByProd.get(p.id) || [],
      tag_ids: tagsByProd.get(p.id) || [],
    }));

    return {
      categories: catRes.data?.length ? catRes.data : seedCatalog.categories,
      tags: tagRes.data?.length ? tagRes.data : seedCatalog.tags,
      products: products.length ? products : seedCatalog.products,
      portfolioItems: portRes.data?.length ? portRes.data : seedCatalog.portfolioItems,
      settings: seedCatalog.settings,
      redirects: redRes.data || [],
    };
  } catch (err) {
    console.warn('[prerender] Falling back to seed catalog:', err.message);
    return seedCatalog;
  }
}

async function run() {
  const templatePath = path.join(distDir, 'index.html');
  const rawTemplate = fs.readFileSync(templatePath, 'utf-8');

  // Preserve clean SPA shell for client-only routes (/admin, /account, /checkout, /orders)
  const spaHtml = rawTemplate
    .replace('<!--app-head-->', '<meta name="robots" content="noindex, nofollow" />')
    .replace('<!--app-html-->', '');
  fs.writeFileSync(path.join(distDir, 'spa.html'), spaHtml, 'utf-8');

  const { render, SEED_CATALOG } = await import(ssrEntryPath);
  const catalog = await loadCatalogForBuild(SEED_CATALOG);

  const staticRoutes = [
    '/',
    '/commissions',
    '/portfolio',
    '/about',
    '/faq',
    '/terms',
    '/refund-policy',
    '/privacy-policy',
    '/contact',
  ];

  const categoryRoutes = catalog.categories.map((c) => `/category/${c.slug}`);
  const tagRoutes = catalog.tags.map((t) => `/tag/${t.slug}`);
  const productRoutes = catalog.products.map((p) => `/product/${p.slug}`);

  const allRoutes = [...staticRoutes, ...categoryRoutes, ...tagRoutes, ...productRoutes];

  for (const route of allRoutes) {
    const { html, head } = render(route, catalog, siteUrl);
    // Strip default <title> and <meta name="description"> from base template when SSR provides route-specific SEO tags
    let doc = rawTemplate;
    if (head) {
      doc = doc
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(/<meta\s+name="description"[\s\S]*?\/>/i, '')
        .replace('<!--app-head-->', head);
    } else {
      doc = doc.replace('<!--app-head-->', '');
    }
    doc = doc.replace('<!--app-html-->', html);

    const outPath =
      route === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, route.slice(1), 'index.html');

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, doc, 'utf-8');
  }

  // Generate sitemap.xml (Section 6)
  const today = new Date().toISOString().split('T')[0];
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes
  .map(
    (r) => `  <url>
    <loc>${siteUrl}${r}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r === '/' || r === '/commissions' ? 'weekly' : 'monthly'}</changefreq>
    <priority>${r === '/' ? '1.0' : r.startsWith('/product/') ? '0.9' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');

  // Generate robots.txt (Section 6)
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /checkout
Disallow: /orders
Disallow: /login
Disallow: /signup

Sitemap: ${siteUrl}/sitemap.xml
`;
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');

  console.log(`[prerender] Pre-rendered ${allRoutes.length} routes + sitemap.xml + robots.txt`);
}

run().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
