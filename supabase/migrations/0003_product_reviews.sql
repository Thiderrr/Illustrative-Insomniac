-- Illustrative Insomniac — Product Reviews & Tier Ratings
-- Supabase / Postgres Migration 0003

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  product_id uuid not null references public.products(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  comment text not null default '',
  is_published boolean not null default true,
  unique (order_id)
);

create trigger trg_product_reviews_updated_at
  before update on public.product_reviews
  for each row execute function public.set_updated_at();

alter table public.product_reviews enable row level security;

create policy "Public read published reviews or admin reads all"
  on public.product_reviews for select
  using (is_published = true or buyer_id = auth.uid() or public.is_admin());

create policy "Buyers insert review for own completed order"
  on public.product_reviews for insert
  with check (
    buyer_id = auth.uid()
    and exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.buyer_id = auth.uid()
        and o.product_id = product_id
        and o.status = 'completed'
    )
  );

create policy "Buyers update own review"
  on public.product_reviews for update
  using (buyer_id = auth.uid())
  with check (buyer_id = auth.uid());

create policy "Admins manage all reviews"
  on public.product_reviews for all
  using (public.is_admin())
  with check (public.is_admin());
