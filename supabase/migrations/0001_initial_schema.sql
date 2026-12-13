-- Illustrative Insomniac — Initial Schema, RLS, Storage & Transactional RPCs
-- Supabase / Postgres Migration 0001

create extension if not exists "pgcrypto";

-- ============================================================================
-- Helper functions & triggers
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Profiles
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  display_name text not null default '',
  email text not null unique,
  role text not null default 'buyer' check (role in ('buyer', 'admin')),
  preferred_currency text not null default 'PHP' check (preferred_currency in ('PHP', 'USD')),
  contact_handle text,
  is_active boolean not null default true
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role, preferred_currency)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(coalesce(new.email, ''), '@', 1)),
    'buyer',
    coalesce(nullif(new.raw_user_meta_data->>'preferred_currency', ''), 'PHP')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helper checked exclusively from profiles table (never client JWT claims)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

-- ============================================================================
-- 2. Categories & Tags
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  sort_order integer not null default 0,
  seo_title text not null default '',
  seo_description text not null default ''
);

create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null,
  slug text not null unique
);

create trigger trg_tags_updated_at
  before update on public.tags
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. Products, Images, Tags, Redirects, Portfolio
-- ============================================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  slug text not null unique,
  category_id uuid not null references public.categories(id) on delete restrict,
  seller_id uuid references public.profiles(id) on delete set null,
  short_description text not null default '',
  description text not null default '',
  price_php numeric(10,2) not null check (price_php >= 0),
  price_usd numeric(10,2) not null check (price_usd >= 0),
  deposit_percent integer not null default 50 check (deposit_percent between 10 and 100),
  included_revisions integer not null default 2 check (included_revisions >= 0),
  turnaround_days integer not null default 7 check (turnaround_days >= 1),
  terms text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  seo_title text not null default '',
  seo_description text not null default '',
  cover_image_path text not null default ''
);

create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0
);

create trigger trg_product_images_updated_at
  before update on public.product_images
  for each row execute function public.set_updated_at();

create table if not exists public.product_tags (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  product_id uuid not null references public.products(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  unique (product_id, tag_id)
);

create trigger trg_product_tags_updated_at
  before update on public.product_tags
  for each row execute function public.set_updated_at();

create table if not exists public.slug_redirects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  entity_type text not null check (entity_type in ('product', 'category', 'tag')),
  old_slug text not null,
  new_slug text not null,
  unique (entity_type, old_slug)
);

create trigger trg_slug_redirects_updated_at
  before update on public.slug_redirects
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  description text not null default '',
  product_id uuid references public.products(id) on delete set null,
  image_path text not null default '',
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true
);

create trigger trg_portfolio_items_updated_at
  before update on public.portfolio_items
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. Site Settings
-- ============================================================================
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  key text not null unique,
  value jsonb not null default '{}'::jsonb
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. Orders, Order Assets, Events, Messages, Payments, Waitlist
-- ============================================================================
create sequence if not exists public.order_number_seq start 1001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  order_number text not null unique,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  seller_id uuid references public.profiles(id) on delete set null,
  product_id uuid not null references public.products(id) on delete restrict,
  currency text not null check (currency in ('PHP', 'USD')),
  total_amount numeric(10,2) not null check (total_amount >= 0),
  deposit_amount numeric(10,2) not null check (deposit_amount >= 0),
  balance_amount numeric(10,2) not null check (balance_amount >= 0),
  extra_characters integer not null default 0 check (extra_characters between 0 and 3),
  extra_backgrounds integer not null default 0 check (extra_backgrounds between 0 and 3),
  addon_fee_each numeric(10,2) not null default 0 check (addon_fee_each >= 0),
  status text not null default 'pending_deposit' check (
    status in (
      'pending_deposit',
      'deposit_paid',
      'in_progress',
      'awaiting_approval',
      'balance_due',
      'completed',
      'cancelled',
      'refunded'
    )
  ),
  brief jsonb not null default '{}'::jsonb,
  usage_type text not null default 'personal' check (usage_type in ('personal', 'commercial')),
  revisions_used integer not null default 0 check (revisions_used >= 0),
  expires_at timestamptz
);

create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_assets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('reference', 'preview', 'final')),
  storage_path text not null,
  file_name text not null default '',
  file_size integer not null default 0,
  mime_type text not null default '',
  uploaded_by uuid references public.profiles(id) on delete set null
);

create trigger trg_order_assets_updated_at
  before update on public.order_assets
  for each row execute function public.set_updated_at();

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  note text not null default ''
);

create trigger trg_order_events_updated_at
  before update on public.order_events
  for each row execute function public.set_updated_at();

create table if not exists public.order_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  order_id uuid not null references public.orders(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  attachment_path text
);

create trigger trg_order_messages_updated_at
  before update on public.order_messages
  for each row execute function public.set_updated_at();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  order_id uuid not null references public.orders(id) on delete cascade,
  kind text not null check (kind in ('deposit', 'balance')),
  provider text not null check (provider in ('paypal', 'gcash')),
  provider_ref text not null,
  amount numeric(10,2) not null check (amount >= 0),
  currency text not null check (currency in ('PHP', 'USD')),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  raw_event jsonb not null default '{}'::jsonb,
  unique (provider, provider_ref)
);

create trigger trg_payments_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table if not exists public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'notified', 'claimed', 'expired', 'cancelled')),
  notified_at timestamptz,
  claim_expires_at timestamptz,
  claimed_order_id uuid references public.orders(id) on delete set null
);

create trigger trg_waitlist_entries_updated_at
  before update on public.waitlist_entries
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_tags enable row level security;
alter table public.slug_redirects enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_assets enable row level security;
alter table public.order_events enable row level security;
alter table public.order_messages enable row level security;
alter table public.payments enable row level security;
alter table public.waitlist_entries enable row level security;

-- Profiles
create policy "Users view own profile or admin views all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users update own profile (non-role fields)"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

create policy "Admins manage all profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());

-- Categories & Tags (public read, admin write)
create policy "Public read categories"
  on public.categories for select using (true);
create policy "Admins manage categories"
  on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read tags"
  on public.tags for select using (true);
create policy "Admins manage tags"
  on public.tags for all using (public.is_admin()) with check (public.is_admin());

-- Products & Images & Product Tags (public reads published only)
create policy "Public read published products or admin reads all"
  on public.products for select
  using (status = 'published' or public.is_admin());
create policy "Admins manage products"
  on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read images for published products"
  on public.product_images for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.status = 'published' or public.is_admin())
    )
  );
create policy "Admins manage product images"
  on public.product_images for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read product_tags for published products"
  on public.product_tags for select
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and (p.status = 'published' or public.is_admin())
    )
  );
create policy "Admins manage product_tags"
  on public.product_tags for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read slug_redirects"
  on public.slug_redirects for select using (true);
create policy "Admins manage slug_redirects"
  on public.slug_redirects for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read published portfolio_items"
  on public.portfolio_items for select
  using (is_published = true or public.is_admin());
create policy "Admins manage portfolio_items"
  on public.portfolio_items for all using (public.is_admin()) with check (public.is_admin());

-- Site settings: public can read non-sensitive keys, admin manages all
create policy "Public read public site settings"
  on public.site_settings for select
  using (
    key in (
      'commissions_open',
      'max_active_commissions',
      'max_waitlist_size',
      'waitlist_claim_hours',
      'addon_fee_usd',
      'addon_fee_php',
      'max_addons_per_type',
      'default_deposit_percent',
      'order_expiry_hours',
      'social_links'
    )
    or public.is_admin()
  );
create policy "Admins manage site settings"
  on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- Orders
create policy "Buyers read own orders or admin reads all"
  on public.orders for select
  using (auth.uid() = buyer_id or public.is_admin());
create policy "Buyers insert own orders"
  on public.orders for insert
  with check (auth.uid() = buyer_id);
create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin()) with check (public.is_admin());

-- Order Assets
create policy "Buyers read own order assets (finals only when completed) or admin"
  on public.order_assets for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.buyer_id = auth.uid()
        and (kind <> 'final' or o.status = 'completed')
    )
  );
create policy "Buyers insert reference assets on own orders"
  on public.order_assets for insert
  with check (
    public.is_admin()
    or (
      kind = 'reference'
      and uploaded_by = auth.uid()
      and exists (
        select 1 from public.orders o
        where o.id = order_id and o.buyer_id = auth.uid()
      )
    )
  );
create policy "Admins manage order assets"
  on public.order_assets for all using (public.is_admin()) with check (public.is_admin());

-- Order Events
create policy "Buyers read own order events or admin"
  on public.order_events for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.buyer_id = auth.uid()
    )
  );
create policy "Admins insert order events"
  on public.order_events for insert
  with check (public.is_admin());

-- Order Messages
create policy "Buyers and admins read own order messages"
  on public.order_messages for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.buyer_id = auth.uid()
    )
  );
create policy "Buyers and admins send messages on accessible orders"
  on public.order_messages for insert
  with check (
    sender_id = auth.uid()
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id = order_id and o.buyer_id = auth.uid()
      )
    )
  );

-- Payments
create policy "Buyers read own order payments or admin"
  on public.payments for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders o
      where o.id = order_id and o.buyer_id = auth.uid()
    )
  );
create policy "Admins manage payments"
  on public.payments for all using (public.is_admin()) with check (public.is_admin());

-- Waitlist Entries
create policy "Buyers read own waitlist entries or admin"
  on public.waitlist_entries for select
  using (auth.uid() = user_id or public.is_admin());
create policy "Buyers insert own waitlist entry"
  on public.waitlist_entries for insert
  with check (auth.uid() = user_id);
create policy "Buyers cancel own waitlist entry"
  on public.waitlist_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and status = 'cancelled');
create policy "Admins manage waitlist entries"
  on public.waitlist_entries for all using (public.is_admin()) with check (public.is_admin());

-- ============================================================================
-- 7. Capacity, Waitlist & Order Creation RPCs (Server-side Atomic Logic)
-- ============================================================================
create or replace function public.get_setting_int(p_key text, p_default integer)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value::text)::integer from public.site_settings where key = p_key),
    p_default
  );
$$;

create or replace function public.get_setting_numeric(p_key text, p_default numeric)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value::text)::numeric from public.site_settings where key = p_key),
    p_default
  );
$$;

create or replace function public.get_setting_bool(p_key text, p_default boolean)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select (value::text)::boolean from public.site_settings where key = p_key),
    p_default
  );
$$;

create or replace function public.expire_stale_orders_and_holds()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
begin
  -- Expire unpaid pending_deposit orders past expires_at
  for v_order in
    select id
    from public.orders
    where status = 'pending_deposit'
      and expires_at is not null
      and expires_at <= now()
  loop
    update public.orders
    set status = 'cancelled'
    where id = v_order.id;

    insert into public.order_events (order_id, from_status, to_status, note)
    values (v_order.id, 'pending_deposit', 'cancelled', 'Unpaid deposit expired automatically.');
  end loop;

  -- Expire unclaimed waitlist notifications
  update public.waitlist_entries
  set status = 'expired'
  where status = 'notified'
    and claim_expires_at is not null
    and claim_expires_at <= now();
end;
$$;

create or replace function public.get_capacity_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_commissions_open boolean;
  v_max_active integer;
  v_max_waitlist integer;
  v_active_orders integer;
  v_active_holds integer;
  v_waiting_count integer;
begin
  perform public.expire_stale_orders_and_holds();

  v_commissions_open := public.get_setting_bool('commissions_open', true);
  v_max_active := public.get_setting_int('max_active_commissions', 2);
  v_max_waitlist := public.get_setting_int('max_waitlist_size', 2);

  select count(*) into v_active_orders
  from public.orders
  where status in ('pending_deposit', 'deposit_paid', 'in_progress', 'awaiting_approval', 'balance_due');

  select count(*) into v_active_holds
  from public.waitlist_entries
  where status = 'notified' and (claim_expires_at is null or claim_expires_at > now());

  select count(*) into v_waiting_count
  from public.waitlist_entries
  where status = 'waiting';

  return jsonb_build_object(
    'commissions_open', v_commissions_open,
    'max_active_commissions', v_max_active,
    'active_count', v_active_orders + v_active_holds,
    'active_orders', v_active_orders,
    'active_holds', v_active_holds,
    'is_full', (not v_commissions_open) or ((v_active_orders + v_active_holds) >= v_max_active),
    'waitlist_count', v_waiting_count + v_active_holds,
    'max_waitlist_size', v_max_waitlist,
    'waitlist_full', (v_waiting_count + v_active_holds) >= v_max_waitlist
  );
end;
$$;

create or replace function public.advance_waitlist()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_active integer;
  v_claim_hours integer;
  v_active_count integer;
  v_next_id uuid;
begin
  perform public.expire_stale_orders_and_holds();

  if not public.get_setting_bool('commissions_open', true) then
    return null;
  end if;

  v_max_active := public.get_setting_int('max_active_commissions', 2);
  v_claim_hours := public.get_setting_int('waitlist_claim_hours', 24);

  select (
    (select count(*) from public.orders where status in ('pending_deposit', 'deposit_paid', 'in_progress', 'awaiting_approval', 'balance_due'))
    + (select count(*) from public.waitlist_entries where status = 'notified' and (claim_expires_at is null or claim_expires_at > now()))
  ) into v_active_count;

  if v_active_count >= v_max_active then
    return null;
  end if;

  select id into v_next_id
  from public.waitlist_entries
  where status = 'waiting'
  order by created_at asc
  limit 1
  for update skip locked;

  if v_next_id is null then
    return null;
  end if;

  update public.waitlist_entries
  set
    status = 'notified',
    notified_at = now(),
    claim_expires_at = now() + make_interval(hours => v_claim_hours)
  where id = v_next_id;

  return v_next_id;
end;
$$;

create or replace function public.create_commission_order(
  p_product_id uuid,
  p_currency text,
  p_extra_characters integer,
  p_extra_backgrounds integer,
  p_usage_type text,
  p_brief jsonb
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_buyer_id uuid;
  v_product public.products%rowtype;
  v_commissions_open boolean;
  v_max_active integer;
  v_max_addons integer;
  v_expiry_hours integer;
  v_addon_fee numeric(10,2);
  v_base_price numeric(10,2);
  v_total numeric(10,2);
  v_deposit numeric(10,2);
  v_balance numeric(10,2);
  v_active_orders integer;
  v_active_holds integer;
  v_hold_id uuid;
  v_order_num text;
  v_order public.orders%rowtype;
begin
  v_buyer_id := auth.uid();
  if v_buyer_id is null then
    raise exception 'Authentication required to place an order.';
  end if;

  if p_currency not in ('PHP', 'USD') then
    raise exception 'Unsupported currency.';
  end if;

  if p_usage_type not in ('personal', 'commercial') then
    raise exception 'Invalid usage type.';
  end if;

  -- Serialize capacity check inside this transaction
  perform pg_advisory_xact_lock(90421001);
  perform public.expire_stale_orders_and_holds();

  v_commissions_open := public.get_setting_bool('commissions_open', true);
  if not v_commissions_open then
    raise exception 'Commissions are currently closed.';
  end if;

  v_max_active := public.get_setting_int('max_active_commissions', 2);
  v_max_addons := public.get_setting_int('max_addons_per_type', 3);
  v_expiry_hours := public.get_setting_int('order_expiry_hours', 24);

  if p_extra_characters < 0 or p_extra_characters > v_max_addons then
    raise exception 'Extra characters must be between 0 and %.', v_max_addons;
  end if;
  if p_extra_backgrounds < 0 or p_extra_backgrounds > v_max_addons then
    raise exception 'Extra backgrounds must be between 0 and %.', v_max_addons;
  end if;

  -- Check if buyer is claiming an active waitlist hold
  select id into v_hold_id
  from public.waitlist_entries
  where user_id = v_buyer_id
    and status = 'notified'
    and (claim_expires_at is null or claim_expires_at > now())
  order by notified_at asc
  limit 1;

  select count(*) into v_active_orders
  from public.orders
  where status in ('pending_deposit', 'deposit_paid', 'in_progress', 'awaiting_approval', 'balance_due');

  select count(*) into v_active_holds
  from public.waitlist_entries
  where status = 'notified'
    and (claim_expires_at is null or claim_expires_at > now())
    and (v_hold_id is null or id <> v_hold_id);

  if (v_active_orders + v_active_holds) >= v_max_active then
    raise exception 'Commissions are full, check back soon.';
  end if;

  select * into v_product
  from public.products
  where id = p_product_id and status = 'published';

  if not found then
    raise exception 'Commission tier is unavailable.';
  end if;

  if p_currency = 'PHP' then
    v_base_price := v_product.price_php;
    v_addon_fee := public.get_setting_numeric('addon_fee_php', 600);
  else
    v_base_price := v_product.price_usd;
    v_addon_fee := public.get_setting_numeric('addon_fee_usd', 10);
  end if;

  v_total := round(v_base_price + ((p_extra_characters + p_extra_backgrounds) * v_addon_fee), 2);
  v_deposit := round((v_total * v_product.deposit_percent) / 100.0, 2);
  v_balance := round(v_total - v_deposit, 2);
  v_order_num := 'INS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0');

  insert into public.orders (
    order_number,
    buyer_id,
    seller_id,
    product_id,
    currency,
    total_amount,
    deposit_amount,
    balance_amount,
    extra_characters,
    extra_backgrounds,
    addon_fee_each,
    status,
    brief,
    usage_type,
    expires_at
  ) values (
    v_order_num,
    v_buyer_id,
    v_product.seller_id,
    v_product.id,
    p_currency,
    v_total,
    v_deposit,
    v_balance,
    p_extra_characters,
    p_extra_backgrounds,
    v_addon_fee,
    'pending_deposit',
    coalesce(p_brief, '{}'::jsonb),
    p_usage_type,
    now() + make_interval(hours => v_expiry_hours)
  )
  returning * into v_order;

  insert into public.order_events (order_id, from_status, to_status, actor_id, note)
  values (v_order.id, null, 'pending_deposit', v_buyer_id, 'Order created; awaiting deposit payment.');

  if v_hold_id is not null then
    update public.waitlist_entries
    set status = 'claimed', claimed_order_id = v_order.id
    where id = v_hold_id;
  end if;

  return v_order;
end;
$$;

create or replace function public.join_waitlist(p_product_id uuid)
returns public.waitlist_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_max_waitlist integer;
  v_current_waitlist integer;
  v_existing public.waitlist_entries%rowtype;
  v_entry public.waitlist_entries%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required to join the waitlist.';
  end if;

  perform pg_advisory_xact_lock(90421002);
  perform public.expire_stale_orders_and_holds();

  select * into v_existing
  from public.waitlist_entries
  where user_id = v_user_id and status in ('waiting', 'notified')
  limit 1;

  if found then
    return v_existing;
  end if;

  v_max_waitlist := public.get_setting_int('max_waitlist_size', 2);

  select count(*) into v_current_waitlist
  from public.waitlist_entries
  where status in ('waiting', 'notified');

  if v_current_waitlist >= v_max_waitlist then
    raise exception 'Waitlist is currently full.';
  end if;

  insert into public.waitlist_entries (user_id, product_id, status)
  values (v_user_id, p_product_id, 'waiting')
  returning * into v_entry;

  return v_entry;
end;
$$;

create or replace function public.approve_order_preview(p_order_id uuid)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order
  from public.orders
  where id = p_order_id and buyer_id = auth.uid();

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.status <> 'awaiting_approval' then
    raise exception 'Order is not awaiting buyer approval.';
  end if;

  update public.orders
  set status = 'balance_due'
  where id = p_order_id
  returning * into v_order;

  insert into public.order_events (order_id, from_status, to_status, actor_id, note)
  values (p_order_id, 'awaiting_approval', 'balance_due', auth.uid(), 'Buyer approved preview; remaining balance due.');

  return v_order;
end;
$$;

-- ============================================================================
-- 8. Storage Buckets & Policies
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('order-references', 'order-references', false),
  ('order-previews', 'order-previews', false),
  ('order-finals', 'order-finals', false)
on conflict (id) do nothing;

-- Product images: public read, admin write
create policy "Public read product-images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins manage product-images"
  on storage.objects for all
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

-- Order references: buyer (own order folder <order_id>/...) & admin
create policy "Read order-references for owner or admin"
  on storage.objects for select
  using (
    bucket_id = 'order-references'
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[1]
          and o.buyer_id = auth.uid()
      )
    )
  );

create policy "Upload order-references for owner or admin"
  on storage.objects for insert
  with check (
    bucket_id = 'order-references'
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[1]
          and o.buyer_id = auth.uid()
      )
    )
  );

-- Order previews: buyer & admin read, admin write
create policy "Read order-previews for owner or admin"
  on storage.objects for select
  using (
    bucket_id = 'order-previews'
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[1]
          and o.buyer_id = auth.uid()
      )
    )
  );

create policy "Admins manage order-previews"
  on storage.objects for all
  using (bucket_id = 'order-previews' and public.is_admin())
  with check (bucket_id = 'order-previews' and public.is_admin());

-- Order finals: buyer read ONLY when completed, admin full access
create policy "Read order-finals when completed or admin"
  on storage.objects for select
  using (
    bucket_id = 'order-finals'
    and (
      public.is_admin()
      or exists (
        select 1 from public.orders o
        where o.id::text = (storage.foldername(name))[1]
          and o.buyer_id = auth.uid()
          and o.status = 'completed'
      )
    )
  );

create policy "Admins manage order-finals"
  on storage.objects for all
  using (bucket_id = 'order-finals' and public.is_admin())
  with check (bucket_id = 'order-finals' and public.is_admin());

-- ============================================================================
-- 9. API Role Grants (RLS enforces row-level access for anon/authenticated)
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;
