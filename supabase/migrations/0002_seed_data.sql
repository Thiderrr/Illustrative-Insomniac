-- Illustrative Insomniac — Initial Seed Data (Settings, Categories, Tags, Tiers, Portfolio)
-- Supabase / Postgres Migration 0002

insert into public.site_settings (key, value) values
  ('commissions_open', 'true'::jsonb),
  ('max_active_commissions', '2'::jsonb),
  ('max_waitlist_size', '2'::jsonb),
  ('waitlist_claim_hours', '24'::jsonb),
  ('addon_fee_usd', '10'::jsonb),
  ('addon_fee_php', '600'::jsonb),
  ('max_addons_per_type', '3'::jsonb),
  ('default_deposit_percent', '50'::jsonb),
  ('order_expiry_hours', '24'::jsonb),
  ('admin_notification_email', '"fol109238@gmail.com"'::jsonb),
  ('social_links', '{"instagram":"https://instagram.com","x":"https://x.com","discord":"https://discord.com"}'::jsonb)
on conflict (key) do nothing;

insert into public.categories (id, name, slug, description, sort_order, seo_title, seo_description) values
  ('11111111-1111-4111-8111-111111111101', 'Portraits', 'portraits', 'Expressive headshots and bust illustrations tailored for avatars, gifts, and character spotlights.', 1, 'Portrait Commissions — Illustrative Insomniac', 'Order custom digital portrait and bust art commissions in PHP or USD.'),
  ('11111111-1111-4111-8111-111111111102', 'Characters', 'characters', 'Half-body and full-body character designs, OC sheets, and stylized tabletop heroes.', 2, 'Character Commissions — Illustrative Insomniac', 'Custom half-body and full-body character art commissions with clear turnaround.'),
  ('11111111-1111-4111-8111-111111111103', 'Illustrations', 'illustrations', 'Atmospheric scene illustrations with lighting, storytelling mood, and scenic depth.', 3, 'Full Scene Illustrations — Illustrative Insomniac', 'Detailed full-scene digital art commissions for personal or commercial use.')
on conflict (slug) do nothing;

insert into public.tags (id, name, slug) values
  ('22222222-2222-4222-8222-222222222201', 'Anime', 'anime'),
  ('22222222-2222-4222-8222-222222222202', 'Chibi', 'chibi'),
  ('22222222-2222-4222-8222-222222222203', 'Fantasy', 'fantasy'),
  ('22222222-2222-4222-8222-222222222204', 'Pet', 'pet'),
  ('22222222-2222-4222-8222-222222222205', 'Background', 'background')
on conflict (slug) do nothing;

insert into public.products (
  id, title, slug, category_id, short_description, description,
  price_php, price_usd, deposit_percent, included_revisions, turnaround_days,
  terms, status, featured, seo_title, seo_description, cover_image_path
) values
  (
    '33333333-3333-4333-8333-333333333301',
    'Clean Sketch Bust',
    'clean-sketch-bust',
    '11111111-1111-4111-8111-111111111101',
    'Expressive monochrome or tinted line sketch from shoulders up with subtle atmospheric wash.',
    'Ideal for character concepts, social avatars, and quick gifts. Delivered as a high-resolution PNG (300 DPI) with clean linework and soft tonal accents. Strictly SFW only (no NSFW or gore).',
    1200.00, 22.00, 50, 2, 5,
    'Includes 2 sketch revisions prior to finalization. Personal use by default; commercial rights available in brief.',
    'published', true,
    'Clean Sketch Bust Commission — Illustrative Insomniac',
    'Order a Clean Sketch Bust art commission starting at ₱1,200 / $22 with 5-day turnaround.',
    'placeholder:Clean Sketch Bust'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'Flat Color Portrait',
    'flat-color-portrait',
    '11111111-1111-4111-8111-111111111101',
    'Crisp ink lines paired with harmonious flat colors and simple graphic backdrop.',
    'A vibrant, clean-lined bust portrait with carefully curated palette flats, eye highlights, and a minimalist color card backdrop. Delivered as 3000×3000 px PNG.',
    2200.00, 40.00, 50, 2, 7,
    'Includes 1 sketch check-in and 1 color adjustment revision. No NSFW or gore.',
    'published', true,
    'Flat Color Portrait Commission — Illustrative Insomniac',
    'Vibrant Flat Color Portrait commissions in PHP or USD with 50% deposit.',
    'placeholder:Flat Color Portrait'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'Full Render Character Half-Body',
    'full-render-half-body',
    '11111111-1111-4111-8111-111111111102',
    'Painterly lighting, rich cel-and-soft shading, and dynamic waist-up character posing.',
    'Our signature tier for OCs, Vtubers, and D&D heroes. Includes detailed clothing folds, dramatic rim lighting, and a complimentary soft bokeh or gradient backdrop. Up to 3 extra characters or backgrounds can be added.',
    4200.00, 75.00, 50, 3, 12,
    'Includes 3 revisions across sketch and color stages. Commercial usage available.',
    'published', true,
    'Full Render Half-Body Character Commission — Illustrative Insomniac',
    'Signature Full Render Half-Body character art commissions with dramatic lighting.',
    'placeholder:Full Render Half-Body'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'Chibi Comfort Duo',
    'chibi-comfort-duo',
    '11111111-1111-4111-8111-111111111102',
    'Squishy, stylized chibi character with optional pet companion and cozy sticker-ready border.',
    'Cute stylized chibi full-body with expressive eyes, cozy outfit details, and transparent PNG + sticker-cut versions. Perfect for streams, badges, and gifts.',
    1800.00, 32.00, 50, 2, 6,
    'Includes 2 revisions during sketch/base color stage. Strictly SFW.',
    'published', false,
    'Chibi Comfort Commission — Illustrative Insomniac',
    'Cute stylized Chibi art commission ready for avatars, badges, and gifts.',
    'placeholder:Chibi Comfort Duo'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'Full Render Scenic Illustration',
    'full-render-scenic-illustration',
    '11111111-1111-4111-8111-111111111103',
    'Complete story-driven key visual with integrated environment, lighting, and full-body subject.',
    'A cinematic full-color illustration featuring your character(s) integrated into a custom atmospheric environment—neon rooftops, cozy midnight cafes, or twilight forests. Delivered at 4K+ resolution.',
    6500.00, 115.00, 50, 3, 18,
    'Includes thumbnail composition check, clean sketch review, and final color polish revision.',
    'published', true,
    'Full Render Scenic Illustration — Illustrative Insomniac',
    'Book a cinematic Full Render Scenic Illustration with custom environment art.',
    'placeholder:Full Render Scenic Illustration'
  )
on conflict (slug) do nothing;

insert into public.product_tags (product_id, tag_id) values
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201'),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201'),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222203'),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222201'),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222203'),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222202'),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222204'),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222203'),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222205')
on conflict (product_id, tag_id) do nothing;

insert into public.portfolio_items (title, description, product_id, image_path, alt_text, sort_order, is_published) values
  ('Midnight Rooftop Study', 'Atmosphere-focused full scene with cool indigo highlights.', '33333333-3333-4333-8333-333333333305', 'placeholder:Midnight Rooftop Study', 'Placeholder artwork for Midnight Rooftop Study', 1, true),
  ('Astral Archivist Bust', 'Flat color portrait with gold-rimmed glasses and soft palette.', '33333333-3333-4333-8333-333333333302', 'placeholder:Astral Archivist Bust', 'Placeholder artwork for Astral Archivist Bust', 2, true),
  ('Moonlit Paladin Half-Body', 'Full render half-body showcasing armor reflections and cape flow.', '33333333-3333-4333-8333-333333333303', 'placeholder:Moonlit Paladin Half-Body', 'Placeholder artwork for Moonlit Paladin Half-Body', 3, true),
  ('Matcha & Shiba Chibi', 'Cozy chibi character paired with a sleepy Shiba companion.', '33333333-3333-4333-8333-333333333304', 'placeholder:Matcha & Shiba Chibi', 'Placeholder artwork for Matcha & Shiba Chibi', 4, true);
