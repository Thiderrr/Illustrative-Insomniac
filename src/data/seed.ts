import type {
  Category,
  Order,
  OrderAsset,
  OrderEvent,
  OrderMessage,
  Payment,
  PortfolioItem,
  Product,
  ProductReview,
  Profile,
  SiteSettings,
  SlugRedirect,
  Tag,
  WaitlistEntry,
} from '../types';

const nowIso = new Date().toISOString();

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  commissions_open: true,
  max_active_commissions: 2,
  max_waitlist_size: 2,
  waitlist_claim_hours: 24,
  addon_fee_usd: 10,
  addon_fee_php: 600,
  max_addons_per_type: 3,
  default_deposit_percent: 50,
  order_expiry_hours: 24,
  admin_notification_email: 'fol109238@gmail.com',
  social_links: {
    instagram: 'https://instagram.com',
    x: 'https://x.com',
    discord: 'https://discord.com',
  },
};

export const SEED_CATEGORIES: Category[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    created_at: nowIso,
    updated_at: nowIso,
    name: 'Portraits',
    slug: 'portraits',
    description:
      'Expressive headshots and bust illustrations tailored for avatars, gifts, and character spotlights.',
    sort_order: 1,
    seo_title: 'Portrait Commissions — Illustrative Insomniac',
    seo_description: 'Order custom digital portrait and bust art commissions in PHP or USD.',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    created_at: nowIso,
    updated_at: nowIso,
    name: 'Characters',
    slug: 'characters',
    description:
      'Half-body and full-body character designs, OC sheets, and stylized tabletop heroes.',
    sort_order: 2,
    seo_title: 'Character Commissions — Illustrative Insomniac',
    seo_description: 'Custom half-body and full-body character art commissions with clear turnaround.',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    created_at: nowIso,
    updated_at: nowIso,
    name: 'Illustrations',
    slug: 'illustrations',
    description:
      'Atmospheric scene illustrations with lighting, storytelling mood, and scenic depth.',
    sort_order: 3,
    seo_title: 'Full Scene Illustrations — Illustrative Insomniac',
    seo_description: 'Detailed full-scene digital art commissions for personal or commercial use.',
  },
];

export const SEED_TAGS: Tag[] = [
  { id: '22222222-2222-4222-8222-222222222201', created_at: nowIso, updated_at: nowIso, name: 'Anime', slug: 'anime' },
  { id: '22222222-2222-4222-8222-222222222202', created_at: nowIso, updated_at: nowIso, name: 'Chibi', slug: 'chibi' },
  { id: '22222222-2222-4222-8222-222222222203', created_at: nowIso, updated_at: nowIso, name: 'Fantasy', slug: 'fantasy' },
  { id: '22222222-2222-4222-8222-222222222204', created_at: nowIso, updated_at: nowIso, name: 'Pet', slug: 'pet' },
  { id: '22222222-2222-4222-8222-222222222205', created_at: nowIso, updated_at: nowIso, name: 'Background', slug: 'background' },
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    created_at: nowIso,
    updated_at: nowIso,
    title: 'Clean Sketch Bust',
    slug: 'clean-sketch-bust',
    category_id: '11111111-1111-4111-8111-111111111101',
    seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    short_description:
      'Expressive monochrome or tinted line sketch from shoulders up with subtle atmospheric wash.',
    description:
      'Ideal for character concepts, social avatars, and quick gifts. Delivered as a high-resolution PNG (300 DPI) with clean linework and soft tonal accents. Strictly SFW only (no NSFW or gore).',
    price_php: 1200,
    price_usd: 22,
    deposit_percent: 50,
    included_revisions: 2,
    turnaround_days: 5,
    terms:
      'Includes 2 sketch revisions prior to finalization. Personal use by default; commercial rights available in brief.',
    status: 'published',
    featured: true,
    seo_title: 'Clean Sketch Bust Commission — Illustrative Insomniac',
    seo_description: 'Order a Clean Sketch Bust art commission starting at ₱1,200 / $22 with 5-day turnaround.',
    cover_image_path: 'placeholder:Clean Sketch Bust',
    images: [
      { id: 'img-101', product_id: '33333333-3333-4333-8333-333333333301', storage_path: 'placeholder:Clean Sketch Bust', alt_text: 'Clean Sketch Bust sample layout', sort_order: 1 },
      { id: 'img-102', product_id: '33333333-3333-4333-8333-333333333301', storage_path: 'placeholder:Linework Close-Up', alt_text: 'Clean Sketch Bust linework detail', sort_order: 2 },
    ],
    tag_ids: ['22222222-2222-4222-8222-222222222201'],
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    created_at: nowIso,
    updated_at: nowIso,
    title: 'Flat Color Portrait',
    slug: 'flat-color-portrait',
    category_id: '11111111-1111-4111-8111-111111111101',
    seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    short_description:
      'Crisp ink lines paired with harmonious flat colors and simple graphic backdrop.',
    description:
      'A vibrant, clean-lined bust portrait with carefully curated palette flats, eye highlights, and a minimalist color card backdrop. Delivered as 3000×3000 px PNG.',
    price_php: 2200,
    price_usd: 40,
    deposit_percent: 50,
    included_revisions: 2,
    turnaround_days: 7,
    terms: 'Includes 1 sketch check-in and 1 color adjustment revision. No NSFW or gore.',
    status: 'published',
    featured: true,
    seo_title: 'Flat Color Portrait Commission — Illustrative Insomniac',
    seo_description: 'Vibrant Flat Color Portrait commissions in PHP or USD with 50% deposit.',
    cover_image_path: 'placeholder:Flat Color Portrait',
    images: [
      { id: 'img-201', product_id: '33333333-3333-4333-8333-333333333302', storage_path: 'placeholder:Flat Color Portrait', alt_text: 'Flat Color Portrait sample frame', sort_order: 1 },
      { id: 'img-202', product_id: '33333333-3333-4333-8333-333333333302', storage_path: 'placeholder:Palette Variant', alt_text: 'Flat Color Portrait palette preview', sort_order: 2 },
    ],
    tag_ids: ['22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222203'],
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    created_at: nowIso,
    updated_at: nowIso,
    title: 'Full Render Character Half-Body',
    slug: 'full-render-half-body',
    category_id: '11111111-1111-4111-8111-111111111102',
    seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    short_description:
      'Painterly lighting, rich cel-and-soft shading, and dynamic waist-up character posing.',
    description:
      'Our signature tier for OCs, Vtubers, and D&D heroes. Includes detailed clothing folds, dramatic rim lighting, and a complimentary soft bokeh or gradient backdrop. Up to 3 extra characters or backgrounds can be added.',
    price_php: 4200,
    price_usd: 75,
    deposit_percent: 50,
    included_revisions: 3,
    turnaround_days: 12,
    terms: 'Includes 3 revisions across sketch and color stages. Commercial usage available.',
    status: 'published',
    featured: true,
    seo_title: 'Full Render Half-Body Character Commission — Illustrative Insomniac',
    seo_description: 'Signature Full Render Half-Body character art commissions with dramatic lighting.',
    cover_image_path: 'placeholder:Full Render Half-Body',
    images: [
      { id: 'img-301', product_id: '33333333-3333-4333-8333-333333333303', storage_path: 'placeholder:Full Render Half-Body', alt_text: 'Full Render Half-Body primary placeholder', sort_order: 1 },
      { id: 'img-302', product_id: '33333333-3333-4333-8333-333333333303', storage_path: 'placeholder:Rim Lighting Study', alt_text: 'Full Render Half-Body lighting detail', sort_order: 2 },
    ],
    tag_ids: ['22222222-2222-4222-8222-222222222201', '22222222-2222-4222-8222-222222222203'],
  },
  {
    id: '33333333-3333-4333-8333-333333333304',
    created_at: nowIso,
    updated_at: nowIso,
    title: 'Chibi Comfort Duo',
    slug: 'chibi-comfort-duo',
    category_id: '11111111-1111-4111-8111-111111111102',
    seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    short_description:
      'Squishy, stylized chibi character with optional pet companion and cozy sticker-ready border.',
    description:
      'Cute stylized chibi full-body with expressive eyes, cozy outfit details, and transparent PNG + sticker-cut versions. Perfect for streams, badges, and gifts.',
    price_php: 1800,
    price_usd: 32,
    deposit_percent: 50,
    included_revisions: 2,
    turnaround_days: 6,
    terms: 'Includes 2 revisions during sketch/base color stage. Strictly SFW.',
    status: 'published',
    featured: false,
    seo_title: 'Chibi Comfort Commission — Illustrative Insomniac',
    seo_description: 'Cute stylized Chibi art commission ready for avatars, badges, and gifts.',
    cover_image_path: 'placeholder:Chibi Comfort Duo',
    images: [
      { id: 'img-401', product_id: '33333333-3333-4333-8333-333333333304', storage_path: 'placeholder:Chibi Comfort Duo', alt_text: 'Chibi Comfort Duo placeholder', sort_order: 1 },
    ],
    tag_ids: ['22222222-2222-4222-8222-222222222202', '22222222-2222-4222-8222-222222222204'],
  },
  {
    id: '33333333-3333-4333-8333-333333333305',
    created_at: nowIso,
    updated_at: nowIso,
    title: 'Full Render Scenic Illustration',
    slug: 'full-render-scenic-illustration',
    category_id: '11111111-1111-4111-8111-111111111103',
    seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    short_description:
      'Complete story-driven key visual with integrated environment, lighting, and full-body subject.',
    description:
      'A cinematic full-color illustration featuring your character(s) integrated into a custom atmospheric environment—neon rooftops, cozy midnight cafes, or twilight forests. Delivered at 4K+ resolution.',
    price_php: 6500,
    price_usd: 115,
    deposit_percent: 50,
    included_revisions: 3,
    turnaround_days: 18,
    terms: 'Includes thumbnail composition check, clean sketch review, and final color polish revision.',
    status: 'published',
    featured: true,
    seo_title: 'Full Render Scenic Illustration — Illustrative Insomniac',
    seo_description: 'Book a cinematic Full Render Scenic Illustration with custom environment art.',
    cover_image_path: 'placeholder:Full Render Scenic Illustration',
    images: [
      { id: 'img-501', product_id: '33333333-3333-4333-8333-333333333305', storage_path: 'placeholder:Full Render Scenic Illustration', alt_text: 'Full Render Scenic Illustration placeholder', sort_order: 1 },
    ],
    tag_ids: ['22222222-2222-4222-8222-222222222203', '22222222-2222-4222-8222-222222222205'],
  },
];

export const SEED_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'port-1',
    title: 'Midnight Rooftop Study',
    description: 'Atmosphere-focused full scene with cool indigo highlights.',
    product_id: '33333333-3333-4333-8333-333333333305',
    image_path: 'placeholder:Midnight Rooftop Study',
    alt_text: 'Placeholder artwork for Midnight Rooftop Study',
    sort_order: 1,
    is_published: true,
  },
  {
    id: 'port-2',
    title: 'Astral Archivist Bust',
    description: 'Flat color portrait with gold-rimmed glasses and soft palette.',
    product_id: '33333333-3333-4333-8333-333333333302',
    image_path: 'placeholder:Astral Archivist Bust',
    alt_text: 'Placeholder artwork for Astral Archivist Bust',
    sort_order: 2,
    is_published: true,
  },
  {
    id: 'port-3',
    title: 'Moonlit Paladin Half-Body',
    description: 'Full render half-body showcasing armor reflections and cape flow.',
    product_id: '33333333-3333-4333-8333-333333333303',
    image_path: 'placeholder:Moonlit Paladin Half-Body',
    alt_text: 'Placeholder artwork for Moonlit Paladin Half-Body',
    sort_order: 3,
    is_published: true,
  },
  {
    id: 'port-4',
    title: 'Matcha & Shiba Chibi',
    description: 'Cozy chibi character paired with a sleepy Shiba companion.',
    product_id: '33333333-3333-4333-8333-333333333304',
    image_path: 'placeholder:Matcha & Shiba Chibi',
    alt_text: 'Placeholder artwork for Matcha & Shiba Chibi',
    sort_order: 4,
    is_published: true,
  },
];

export const DEMO_CREDENTIALS = {
  admin: {
    email: 'artist@illustrative-insomniac.demo',
    password: 'InsomniacAdmin!2026',
  },
  buyer: {
    email: 'buyer@illustrative-insomniac.demo',
    password: 'InsomniacBuyer!2026',
  },
} as const;

export const SEED_PROFILES: Profile[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    created_at: nowIso,
    updated_at: nowIso,
    display_name: 'Illustrative Insomniac (Artist)',
    email: DEMO_CREDENTIALS.admin.email,
    role: 'admin',
    preferred_currency: 'PHP',
    contact_handle: '@illustrative.insomniac',
    is_active: true,
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    created_at: nowIso,
    updated_at: nowIso,
    display_name: 'Maya Santos',
    email: DEMO_CREDENTIALS.buyer.email,
    role: 'buyer',
    preferred_currency: 'PHP',
    contact_handle: 'maya#4412',
    is_active: true,
  },
];

export const SEED_REVIEWS: ProductReview[] = [
  {
    id: 'rev-101',
    created_at: new Date(Date.now() - 12 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 86400_000).toISOString(),
    product_id: '33333333-3333-4333-8333-333333333301',
    order_id: '44444444-4444-4444-8444-444444444400',
    buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    buyer_name: 'Maya Santos',
    rating: 5,
    title: 'Crisp linework and fast 4-day delivery!',
    comment:
      'Captured my OC’s expression on the first sketch check-in. The watermarked preview made it super easy to confirm before paying the balance.',
    is_published: true,
  },
  {
    id: 'rev-102',
    created_at: new Date(Date.now() - 9 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 9 * 86400_000).toISOString(),
    product_id: '33333333-3333-4333-8333-333333333302',
    order_id: '44444444-4444-4444-8444-444444444402',
    buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    buyer_name: 'Maya Santos',
    rating: 5,
    title: 'Colors popped right off the screen',
    comment:
      'Loved the clean flat color palette and eye highlights. Paying 50% deposit via GCash was effortless.',
    is_published: true,
  },
  {
    id: 'rev-103',
    created_at: new Date(Date.now() - 6 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 86400_000).toISOString(),
    product_id: '33333333-3333-4333-8333-333333333303',
    order_id: '44444444-4444-4444-8444-444444444403',
    buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    buyer_name: 'Maya Santos',
    rating: 5,
    title: 'Dramatic rim lighting worth every peso',
    comment:
      'Used all 2 sketch tweaks and the final half-body render exceeded expectations. Great communication throughout.',
    is_published: true,
  },
  {
    id: 'rev-104',
    created_at: new Date(Date.now() - 4 * 86400_000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 86400_000).toISOString(),
    product_id: '33333333-3333-4333-8333-333333333305',
    order_id: '44444444-4444-4444-8444-444444444404',
    buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    buyer_name: 'Maya Santos',
    rating: 4,
    title: 'Gorgeous rooftop atmosphere',
    comment:
      'The background mood and lighting were stellar. Took an extra day for final polish, which the artist communicated upfront.',
    is_published: true,
  },
];

export interface LocalDemoState {
  profiles: Profile[];
  passwords?: Record<string, string>;
  categories: Category[];
  tags: Tag[];
  products: Product[];
  reviews?: ProductReview[];
  slug_redirects: SlugRedirect[];
  portfolio_items: PortfolioItem[];
  orders: Order[];
  order_assets: OrderAsset[];
  order_events: OrderEvent[];
  order_messages: OrderMessage[];
  payments: Payment[];
  waitlist_entries: WaitlistEntry[];
  settings: SiteSettings;
  currentUserId: string | null;
}

export function createInitialDemoState(): LocalDemoState {
  const sampleOrderId = '44444444-4444-4444-8444-444444444401';
  const completedOrderId = '44444444-4444-4444-8444-444444444400';
  const yesterday = new Date(Date.now() - 86400_000).toISOString();
  const lastWeek = new Date(Date.now() - 7 * 86400_000).toISOString();

  return {
    profiles: SEED_PROFILES,
    passwords: {
      [DEMO_CREDENTIALS.admin.email]: DEMO_CREDENTIALS.admin.password,
      [DEMO_CREDENTIALS.buyer.email]: DEMO_CREDENTIALS.buyer.password,
    },
    categories: SEED_CATEGORIES,
    tags: SEED_TAGS,
    products: SEED_PRODUCTS,
    reviews: SEED_REVIEWS,
    slug_redirects: [],
    portfolio_items: SEED_PORTFOLIO,
    orders: [
      {
        id: sampleOrderId,
        created_at: yesterday,
        updated_at: yesterday,
        order_number: 'INS-2026-1001',
        buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        product_id: '33333333-3333-4333-8333-333333333302',
        currency: 'PHP',
        total_amount: 2800,
        deposit_amount: 1400,
        balance_amount: 1400,
        extra_characters: 1,
        extra_backgrounds: 0,
        addon_fee_each: 600,
        status: 'awaiting_approval',
        brief: {
          description:
            'Two cozy café baristas smiling with steaming latte cups, soft blue-violet afternoon light.',
          notes: 'Please include small cat pins on their aprons!',
          no_nsfw_gore_confirmed: true,
          contact_handle: 'maya#4412',
        },
        usage_type: 'personal',
        revisions_used: 0,
        expires_at: null,
      },
      {
        id: completedOrderId,
        created_at: lastWeek,
        updated_at: lastWeek,
        order_number: 'INS-2026-1000',
        buyer_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        seller_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        product_id: '33333333-3333-4333-8333-333333333301',
        currency: 'PHP',
        total_amount: 1200,
        deposit_amount: 600,
        balance_amount: 600,
        extra_characters: 0,
        extra_backgrounds: 0,
        addon_fee_each: 600,
        status: 'completed',
        brief: {
          description: 'Clean sketch bust of my D&D elf bard with a lute.',
          notes: 'Warm ink tint preferred.',
          no_nsfw_gore_confirmed: true,
          contact_handle: 'maya#4412',
        },
        usage_type: 'personal',
        revisions_used: 1,
        expires_at: null,
      },
    ],
    order_assets: [
      {
        id: 'asset-preview-sample-1',
        created_at: yesterday,
        order_id: sampleOrderId,
        kind: 'preview',
        storage_path: 'placeholder:Watermarked WIP — Cozy Café Baristas',
        file_name: 'baristas-wip-watermarked.png',
        file_size: 842100,
        mime_type: 'image/png',
        uploaded_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      },
      {
        id: 'asset-final-sample-1',
        created_at: lastWeek,
        order_id: completedOrderId,
        kind: 'final',
        storage_path: 'placeholder:Final High-Res — Elf Bard Sketch Bust',
        file_name: 'elf-bard-sketch-300dpi.png',
        file_size: 4210500,
        mime_type: 'image/png',
        uploaded_by: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      },
    ],
    order_events: [
      {
        id: 'evt-1',
        created_at: yesterday,
        order_id: sampleOrderId,
        from_status: null,
        to_status: 'pending_deposit',
        actor_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        note: 'Order created; awaiting deposit payment.',
      },
      {
        id: 'evt-2',
        created_at: yesterday,
        order_id: sampleOrderId,
        from_status: 'pending_deposit',
        to_status: 'deposit_paid',
        actor_id: null,
        note: 'Deposit confirmed via GCASH (DEMO-GCASH-SAMPLE01).',
      },
      {
        id: 'evt-3',
        created_at: yesterday,
        order_id: sampleOrderId,
        from_status: 'deposit_paid',
        to_status: 'in_progress',
        actor_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        note: 'Brief accepted! Sketch phase started.',
      },
      {
        id: 'evt-4',
        created_at: yesterday,
        order_id: sampleOrderId,
        from_status: 'in_progress',
        to_status: 'awaiting_approval',
        actor_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        note: 'Watermarked WIP preview uploaded for buyer approval.',
      },
      {
        id: 'evt-5',
        created_at: lastWeek,
        order_id: completedOrderId,
        from_status: null,
        to_status: 'completed',
        actor_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        note: 'Completed and delivered final 300 DPI PNG.',
      },
    ],
    order_messages: [
      {
        id: 'msg-1',
        created_at: yesterday,
        order_id: sampleOrderId,
        sender_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        body: 'Thank you for commissioning! I have started blocking out the poses for the two baristas.',
      },
    ],
    payments: [
      {
        id: 'pay-1',
        created_at: yesterday,
        order_id: sampleOrderId,
        kind: 'deposit',
        provider: 'gcash',
        provider_ref: 'DEMO-GCASH-SAMPLE01',
        amount: 1400,
        currency: 'PHP',
        status: 'paid',
      },
      {
        id: 'pay-2',
        created_at: lastWeek,
        order_id: completedOrderId,
        kind: 'deposit',
        provider: 'paypal',
        provider_ref: 'DEMO-PAYPAL-SAMPLE00A',
        amount: 600,
        currency: 'PHP',
        status: 'paid',
      },
      {
        id: 'pay-3',
        created_at: lastWeek,
        order_id: completedOrderId,
        kind: 'balance',
        provider: 'paypal',
        provider_ref: 'DEMO-PAYPAL-SAMPLE00B',
        amount: 600,
        currency: 'PHP',
        status: 'paid',
      },
    ],
    waitlist_entries: [],
    settings: DEFAULT_SITE_SETTINGS,
    currentUserId: null,
  };
}
