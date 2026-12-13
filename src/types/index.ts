export type Currency = 'PHP' | 'USD';
export type UserRole = 'buyer' | 'admin';
export type ProductStatus = 'draft' | 'published' | 'archived';
export type OrderStatus =
  | 'pending_deposit'
  | 'deposit_paid'
  | 'in_progress'
  | 'awaiting_approval'
  | 'balance_due'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type PaymentProvider = 'paypal' | 'gcash';
export type PaymentKind = 'deposit' | 'balance';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type WaitlistStatus = 'waiting' | 'notified' | 'claimed' | 'expired' | 'cancelled';

export interface Profile {
  id: string;
  created_at: string;
  updated_at: string;
  display_name: string;
  email: string;
  role: UserRole;
  preferred_currency: Currency;
  contact_handle?: string | null;
  is_active: boolean;
}

export interface Category {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  seo_title: string;
  seo_description: string;
}

export interface Tag {
  id: string;
  created_at: string;
  updated_at: string;
  name: string;
  slug: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string;
  sort_order: number;
}

export interface Product {
  id: string;
  created_at: string;
  updated_at: string;
  title: string;
  slug: string;
  category_id: string;
  seller_id?: string | null;
  short_description: string;
  description: string;
  price_php: number;
  price_usd: number;
  deposit_percent: number;
  included_revisions: number;
  turnaround_days: number;
  terms: string;
  status: ProductStatus;
  featured: boolean;
  seo_title: string;
  seo_description: string;
  cover_image_path: string;
  images?: ProductImage[];
  tag_ids?: string[];
}

export interface SlugRedirect {
  entity_type: 'product' | 'category' | 'tag';
  old_slug: string;
  new_slug: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string;
  product_id?: string | null;
  image_path: string;
  alt_text: string;
  sort_order: number;
  is_published: boolean;
}

export interface ProductReview {
  id: string;
  created_at: string;
  updated_at: string;
  product_id: string;
  order_id: string;
  buyer_id: string;
  buyer_name?: string;
  rating: number;
  title: string;
  comment: string;
  is_published: boolean;
}

export interface OrderBrief {
  description: string;
  notes?: string;
  no_nsfw_gore_confirmed: boolean;
  contact_handle?: string;
}

export interface Order {
  id: string;
  created_at: string;
  updated_at: string;
  order_number: string;
  buyer_id: string;
  seller_id?: string | null;
  product_id: string;
  currency: Currency;
  total_amount: number;
  deposit_amount: number;
  balance_amount: number;
  extra_characters: number;
  extra_backgrounds: number;
  addon_fee_each: number;
  status: OrderStatus;
  brief: OrderBrief;
  usage_type: 'personal' | 'commercial';
  revisions_used: number;
  expires_at?: string | null;
}

export interface OrderAsset {
  id: string;
  created_at: string;
  order_id: string;
  kind: 'reference' | 'preview' | 'final';
  storage_path: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  uploaded_by?: string | null;
}

export interface OrderEvent {
  id: string;
  created_at: string;
  order_id: string;
  from_status?: string | null;
  to_status: string;
  actor_id?: string | null;
  note: string;
}

export interface OrderMessage {
  id: string;
  created_at: string;
  order_id: string;
  sender_id: string;
  body: string;
  attachment_path?: string | null;
}

export interface Payment {
  id: string;
  created_at: string;
  order_id: string;
  kind: PaymentKind;
  provider: PaymentProvider;
  provider_ref: string;
  amount: number;
  currency: Currency;
  status: PaymentStatus;
  raw_event?: Record<string, unknown>;
}

export interface WaitlistEntry {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  product_id: string;
  status: WaitlistStatus;
  notified_at?: string | null;
  claim_expires_at?: string | null;
  claimed_order_id?: string | null;
}

export interface SiteSettings {
  commissions_open: boolean;
  max_active_commissions: number;
  max_waitlist_size: number;
  waitlist_claim_hours: number;
  addon_fee_usd: number;
  addon_fee_php: number;
  max_addons_per_type: number;
  default_deposit_percent: number;
  order_expiry_hours: number;
  admin_notification_email: string;
  social_links: {
    instagram?: string;
    x?: string;
    discord?: string;
  };
}

export interface CapacitySummary {
  commissions_open: boolean;
  max_active_commissions: number;
  active_count: number;
  active_orders: number;
  active_holds: number;
  is_full: boolean;
  waitlist_count: number;
  max_waitlist_size: number;
  waitlist_full: boolean;
}
