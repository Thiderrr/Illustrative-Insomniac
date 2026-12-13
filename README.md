# Illustrative Insomniac — Custom Art Commission Storefront

Fixed-price digital art commission storefront, buyer order portal, and artist admin dashboard built with **React + Vite (SSG pre-rendering)**, **Netlify Functions**, and **Supabase**.

## Features Implemented

- **Public Storefront & SEO (SSG Pre-rendered)**:
  - Home page with availability banner, featured tiers, categories, how-it-works, and featured portfolio work
  - Catalog (`/commissions`), Category (`/category/:slug`), and Tag (`/tag/:slug`) pages with filtering, sorting, pagination, mobile filter sheet, and slug redirects
  - Product detail pages (`/product/:slug`) with interactive add-ons (`0–3` extra characters/backgrounds), deposit/balance breakdown, waitlist join/claim, sticky mobile CTA, and JSON-LD (`Product`, `BreadcrumbList`, `FAQPage`)
  - Portfolio gallery (`/portfolio`) and static/legal pages (`/about`, `/faq`, `/terms`, `/refund-policy`, `/privacy-policy`, `/contact`)
  - Build-time pre-rendering (`scripts/prerender.mjs`) generating static HTML for all public routes plus `sitemap.xml` and `robots.txt`
- **Multi-Currency (PHP & USD) & Demo Payments**:
  - Auto-detection via Netlify geo header / locale with persistent switcher
  - GCash (PHP only) & PayPal (PHP & USD) behind a unified `PaymentProvider` interface (`netlify/functions/_lib/payments.mjs`)
  - Simulated checkout (`/checkout/mock`) triggering idempotent webhook confirmation (`payment-webhook.mjs`)
- **Queue Capacity & Waitlist**:
  - Atomic Postgres RPCs (`create_commission_order`, `join_waitlist`, `advance_waitlist`) capping active commissions at 2 (editable in `/admin`) and waitlist at 2 with 24-hour claim holds
- **Admin Dashboard (`/admin`)**:
  - Overview metrics, order fulfillment (accept/decline, upload watermarked previews, upload final high-res files, status history, refunds, payment re-sync, waitlist queue), product CRUD + build hook trigger, category/tag CRUD + tag merge, user creation/role management, and site settings

## Local Development

```bash
npm install
npm run dev
```

Without Supabase environment variables set, the app runs in **Local Demo Mode** using `localStorage` persistence and quick Demo Buyer / Demo Admin sign-in buttons on `/login`.

## Connecting Supabase & Netlify

1. Copy `.env.example` to `.env` and fill in your Supabase URL, anon key, and server-side keys.
2. Apply migrations in order on your Supabase project:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_seed_data.sql`
3. Provision an admin login in Supabase Auth (after setting `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_LOGIN_EMAIL`, `ADMIN_LOGIN_PASSWORD`):
   ```bash
   node scripts/create-admin.mjs
   ```
4. Deploy to Netlify (configured via `netlify.toml`) and set the server environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`, `NETLIFY_BUILD_HOOK_URL`).
5. Build command: `npm run build` (outputs `dist/` with pre-rendered routes, `spa.html`, `sitemap.xml`, and `robots.txt`).
# Illustrative-Insomniac
# Illustrative-Insomniac
