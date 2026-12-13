import {
  ACTIVE_ORDER_STATUSES,
  detectDefaultCurrency,
} from '../lib/currency';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  createInitialDemoState,
  DEFAULT_SITE_SETTINGS,
  DEMO_CREDENTIALS,
  SEED_REVIEWS,
  type LocalDemoState,
} from '../data/seed';
import type {
  CapacitySummary,
  Category,
  Currency,
  Order,
  OrderAsset,
  OrderBrief,
  OrderEvent,
  OrderMessage,
  OrderStatus,
  Payment,
  PaymentKind,
  PaymentProvider,
  PortfolioItem,
  Product,
  ProductReview,
  Profile,
  SiteSettings,
  SlugRedirect,
  Tag,
  UserRole,
  WaitlistEntry,
} from '../types';

const DEMO_STORAGE_KEY = 'ii_demo_state_v1';

function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function readDemoState(): LocalDemoState {
  if (typeof window === 'undefined') {
    return createInitialDemoState();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const initial = createInitialDemoState();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as LocalDemoState;
  } catch {
    return createInitialDemoState();
  }
}

function writeDemoState(state: LocalDemoState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function expireDemoState(state: LocalDemoState): boolean {
  const now = Date.now();
  let changed = false;

  state.orders.forEach((order) => {
    if (
      order.status === 'pending_deposit' &&
      order.expires_at &&
      new Date(order.expires_at).getTime() <= now
    ) {
      order.status = 'cancelled';
      order.updated_at = new Date().toISOString();
      state.order_events.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: order.id,
        from_status: 'pending_deposit',
        to_status: 'cancelled',
        actor_id: null,
        note: 'Unpaid deposit expired automatically.',
      });
      changed = true;
    }
  });

  state.waitlist_entries.forEach((entry) => {
    if (
      entry.status === 'notified' &&
      entry.claim_expires_at &&
      new Date(entry.claim_expires_at).getTime() <= now
    ) {
      entry.status = 'expired';
      entry.updated_at = new Date().toISOString();
      changed = true;
    }
  });

  if (changed) {
    advanceDemoWaitlist(state);
    writeDemoState(state);
  }
  return changed;
}

function computeDemoCapacity(state: LocalDemoState): CapacitySummary {
  expireDemoState(state);
  const s = state.settings;
  const activeOrders = state.orders.filter((o) =>
    ACTIVE_ORDER_STATUSES.includes(o.status)
  ).length;
  const activeHolds = state.waitlist_entries.filter(
    (w) =>
      w.status === 'notified' &&
      (!w.claim_expires_at || new Date(w.claim_expires_at).getTime() > Date.now())
  ).length;
  const waitingCount = state.waitlist_entries.filter(
    (w) => w.status === 'waiting'
  ).length;

  const activeCount = activeOrders + activeHolds;
  const waitlistCount = waitingCount + activeHolds;

  return {
    commissions_open: s.commissions_open,
    max_active_commissions: s.max_active_commissions,
    active_count: activeCount,
    active_orders: activeOrders,
    active_holds: activeHolds,
    is_full: !s.commissions_open || activeCount >= s.max_active_commissions,
    waitlist_count: waitlistCount,
    max_waitlist_size: s.max_waitlist_size,
    waitlist_full: waitlistCount >= s.max_waitlist_size,
  };
}

function advanceDemoWaitlist(state: LocalDemoState): WaitlistEntry | null {
  if (!state.settings.commissions_open) return null;
  const activeOrders = state.orders.filter((o) =>
    ACTIVE_ORDER_STATUSES.includes(o.status)
  ).length;
  const activeHolds = state.waitlist_entries.filter(
    (w) =>
      w.status === 'notified' &&
      (!w.claim_expires_at || new Date(w.claim_expires_at).getTime() > Date.now())
  ).length;

  if (activeOrders + activeHolds >= state.settings.max_active_commissions) {
    return null;
  }

  const next = state.waitlist_entries
    .filter((w) => w.status === 'waiting')
    .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];

  if (!next) return null;

  const now = new Date();
  const expires = new Date(
    now.getTime() + state.settings.waitlist_claim_hours * 3600 * 1000
  );
  next.status = 'notified';
  next.notified_at = now.toISOString();
  next.claim_expires_at = expires.toISOString();
  next.updated_at = now.toISOString();
  return next;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

async function parseJsonSafe(res: Response, fallbackError: string) {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const text = await res.text();
    throw new Error(
      `${fallbackError} (Server returned non-JSON response ${res.status}. Restart 'npm run dev' or deploy to Netlify.)`
    );
  }
  return res.json();
}

async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function validateReferenceFile(file: File): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return `${file.name}: Only JPG, PNG, and WebP files are allowed.`;
  }
  if (file.size > 10 * 1024 * 1024) {
    return `${file.name}: Maximum file size is 10 MB.`;
  }
  return null;
}

export const dataService = {
  isDemoBackend(): boolean {
    return !isSupabaseConfigured;
  },

  // --------------------------------------------------------------------------
  // Public Catalog
  // --------------------------------------------------------------------------
  async getPublicCatalog(includeAllProducts = false): Promise<{
    categories: Category[];
    tags: Tag[];
    products: Product[];
    reviews: ProductReview[];
    portfolioItems: PortfolioItem[];
    settings: SiteSettings;
    redirects: SlugRedirect[];
  }> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const reviews = state.reviews ?? SEED_REVIEWS;
      return {
        categories: [...state.categories].sort((a, b) => a.sort_order - b.sort_order),
        tags: [...state.tags].sort((a, b) => a.name.localeCompare(b.name)),
        products: includeAllProducts
          ? state.products
          : state.products.filter((p) => p.status === 'published'),
        reviews: includeAllProducts
          ? reviews
          : reviews.filter((r) => r.is_published),
        portfolioItems: state.portfolio_items.filter((i) => i.is_published),
        settings: state.settings,
        redirects: state.slug_redirects,
      };
    }

    const [catRes, tagRes, prodRes, imgRes, ptRes, revRes, portRes, setRes, redRes] =
      await Promise.all([
        supabase.from('categories').select('*').order('sort_order', { ascending: true }),
        supabase.from('tags').select('*').order('name', { ascending: true }),
        includeAllProducts
          ? supabase.from('products').select('*').order('created_at', { ascending: false })
          : supabase
              .from('products')
              .select('*')
              .eq('status', 'published')
              .order('created_at', { ascending: false }),
        supabase.from('product_images').select('*').order('sort_order', { ascending: true }),
        supabase.from('product_tags').select('*'),
        includeAllProducts
          ? supabase.from('product_reviews').select('*, profiles:buyer_id(display_name)').order('created_at', { ascending: false })
          : supabase
              .from('product_reviews')
              .select('*, profiles:buyer_id(display_name)')
              .eq('is_published', true)
              .order('created_at', { ascending: false }),
        supabase.from('portfolio_items').select('*').order('sort_order', { ascending: true }),
        supabase.from('site_settings').select('*'),
        supabase.from('slug_redirects').select('*'),
      ]);

    const imagesByProd = new Map<string, Product['images']>();
    (imgRes.data || []).forEach((img) => {
      const arr = imagesByProd.get(img.product_id) || [];
      arr.push(img);
      imagesByProd.set(img.product_id, arr);
    });

    const tagsByProd = new Map<string, string[]>();
    (ptRes.data || []).forEach((pt) => {
      const arr = tagsByProd.get(pt.product_id) || [];
      arr.push(pt.tag_id);
      tagsByProd.set(pt.product_id, arr);
    });

    const products: Product[] = (prodRes.data || []).map((p) => ({
      ...p,
      price_php: Number(p.price_php),
      price_usd: Number(p.price_usd),
      images: imagesByProd.get(p.id) || [],
      tag_ids: tagsByProd.get(p.id) || [],
    }));

    const settingsObj: SiteSettings = { ...DEFAULT_SITE_SETTINGS };
    (setRes.data || []).forEach((row: { key: string; value: unknown }) => {
      (settingsObj as unknown as Record<string, unknown>)[row.key] = row.value;
    });

    const reviews: ProductReview[] = (revRes.data || []).map((r: Record<string, unknown>) => ({
      ...(r as unknown as ProductReview),
      buyer_name: (r.profiles as { display_name?: string } | null)?.display_name || 'Verified Buyer',
    }));

    return {
      categories: catRes.data || [],
      tags: tagRes.data || [],
      products,
      reviews,
      portfolioItems: portRes.data || [],
      settings: settingsObj,
      redirects: redRes.data || [],
    };
  },

  async getCapacitySummary(): Promise<CapacitySummary> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      return computeDemoCapacity(state);
    }

    const { data, error } = await supabase.rpc('get_capacity_summary');
    if (error || !data) {
      return {
        commissions_open: true,
        max_active_commissions: 2,
        active_count: 0,
        active_orders: 0,
        active_holds: 0,
        is_full: false,
        waitlist_count: 0,
        max_waitlist_size: 2,
        waitlist_full: false,
      };
    }
    return data as CapacitySummary;
  },

  // --------------------------------------------------------------------------
  // Authentication & Profile
  // --------------------------------------------------------------------------
  async getCurrentProfile(): Promise<Profile | null> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      if (!state.currentUserId) return null;
      return state.profiles.find((p) => p.id === state.currentUserId && p.is_active) || null;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (!profile || !profile.is_active) return null;
    return profile as Profile;
  },

  async signInWithPassword(email: string, password: string): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const normalizedEmail = email.trim().toLowerCase();
      const found = state.profiles.find(
        (p) => p.email.toLowerCase() === normalizedEmail
      );
      if (!found) {
        throw new Error('No account found with that email. Try Demo Sign-In or sign up.');
      }
      if (!found.is_active) {
        throw new Error('This account has been deactivated.');
      }
      const fallbackPassword =
        normalizedEmail === DEMO_CREDENTIALS.admin.email
          ? DEMO_CREDENTIALS.admin.password
          : normalizedEmail === DEMO_CREDENTIALS.buyer.email
          ? DEMO_CREDENTIALS.buyer.password
          : undefined;
      const expectedPassword = state.passwords?.[normalizedEmail] ?? fallbackPassword;
      if (expectedPassword && password !== expectedPassword) {
        throw new Error('Invalid email or password.');
      }
      state.currentUserId = found.id;
      writeDemoState(state);
      return found;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    const profile = await this.getCurrentProfile();
    if (!profile) throw new Error('Account is inactive or missing profile.');
    return profile;
  },

  async signUp(
    email: string,
    password: string,
    displayName: string,
    preferredCurrency?: Currency
  ): Promise<{ profile: Profile | null; needsEmailVerification: boolean }> {
    const currency = preferredCurrency || detectDefaultCurrency();
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      if (state.profiles.some((p) => p.email.toLowerCase() === email.trim().toLowerCase())) {
        throw new Error('An account with this email already exists.');
      }
      const now = new Date().toISOString();
      const profile: Profile = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        display_name: displayName.trim() || email.split('@')[0],
        email: email.trim().toLowerCase(),
        role: 'buyer',
        preferred_currency: currency,
        contact_handle: '',
        is_active: true,
      };
      state.profiles.push(profile);
      state.passwords = {
        ...(state.passwords || {}),
        [profile.email]: password,
      };
      state.currentUserId = profile.id;
      writeDemoState(state);
      return { profile, needsEmailVerification: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          preferred_currency: currency,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      return { profile: null, needsEmailVerification: true };
    }
    const profile = await this.getCurrentProfile();
    return { profile, needsEmailVerification: false };
  },

  async signInWithGoogle(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Google OAuth requires Supabase credentials. Use the Demo Buyer / Demo Admin buttons in local preview mode.'
      );
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  },

  async demoSignIn(role: UserRole): Promise<Profile> {
    const state = readDemoState();
    const match = state.profiles.find((p) => p.role === role && p.is_active);
    if (!match) throw new Error(`No active ${role} demo account available.`);
    state.currentUserId = match.id;
    writeDemoState(state);
    return match;
  },

  async resetPassword(email: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw new Error(error.message);
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      state.currentUserId = null;
      writeDemoState(state);
      return;
    }
    await supabase.auth.signOut();
  },

  async updateProfile(
    userId: string,
    patch: Partial<Pick<Profile, 'display_name' | 'preferred_currency' | 'contact_handle'>>
  ): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const idx = state.profiles.findIndex((p) => p.id === userId);
      if (idx === -1) throw new Error('Profile not found.');
      state.profiles[idx] = {
        ...state.profiles[idx],
        ...patch,
        updated_at: new Date().toISOString(),
      };
      writeDemoState(state);
      return state.profiles[idx];
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Profile;
  },

  // --------------------------------------------------------------------------
  // Buyer Orders, Waitlist, Payments
  // --------------------------------------------------------------------------
  async createOrder(params: {
    buyerId: string;
    productId: string;
    currency: Currency;
    extraCharacters: number;
    extraBackgrounds: number;
    usageType: 'personal' | 'commercial';
    brief: OrderBrief;
    referenceFiles: File[];
  }): Promise<Order> {
    if (params.referenceFiles.length > 5) {
      throw new Error('Maximum of 5 reference images allowed.');
    }
    for (const f of params.referenceFiles) {
      const err = validateReferenceFile(f);
      if (err) throw new Error(err);
    }

    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);

      if (!state.settings.commissions_open) {
        throw new Error('Commissions are currently closed.');
      }

      const hold = state.waitlist_entries.find(
        (w) =>
          w.user_id === params.buyerId &&
          w.status === 'notified' &&
          (!w.claim_expires_at || new Date(w.claim_expires_at).getTime() > Date.now())
      );

      const activeOrders = state.orders.filter((o) =>
        ACTIVE_ORDER_STATUSES.includes(o.status)
      ).length;
      const otherHolds = state.waitlist_entries.filter(
        (w) =>
          w.status === 'notified' &&
          w.id !== hold?.id &&
          (!w.claim_expires_at || new Date(w.claim_expires_at).getTime() > Date.now())
      ).length;

      if (activeOrders + otherHolds >= state.settings.max_active_commissions) {
        throw new Error('Commissions are full, check back soon.');
      }

      const product = state.products.find(
        (p) => p.id === params.productId && p.status === 'published'
      );
      if (!product) throw new Error('Commission tier is unavailable.');

      const maxAddons = state.settings.max_addons_per_type;
      if (
        params.extraCharacters < 0 ||
        params.extraCharacters > maxAddons ||
        params.extraBackgrounds < 0 ||
        params.extraBackgrounds > maxAddons
      ) {
        throw new Error(`Add-ons must be between 0 and ${maxAddons}.`);
      }

      const basePrice =
        params.currency === 'PHP' ? product.price_php : product.price_usd;
      const addonFeeEach =
        params.currency === 'PHP'
          ? state.settings.addon_fee_php
          : state.settings.addon_fee_usd;
      const total = Number(
        (basePrice + (params.extraCharacters + params.extraBackgrounds) * addonFeeEach).toFixed(2)
      );
      const deposit = Number(((total * product.deposit_percent) / 100).toFixed(2));
      const balance = Number((total - deposit).toFixed(2));

      const now = new Date();
      const expiresAt = new Date(
        now.getTime() + state.settings.order_expiry_hours * 3600 * 1000
      );
      const orderNum = `INS-${now.getFullYear()}-${String(1001 + state.orders.length).padStart(4, '0')}`;

      const order: Order = {
        id: uuid(),
        created_at: now.toISOString(),
        updated_at: now.toISOString(),
        order_number: orderNum,
        buyer_id: params.buyerId,
        seller_id: product.seller_id || state.profiles.find((p) => p.role === 'admin')?.id || null,
        product_id: product.id,
        currency: params.currency,
        total_amount: total,
        deposit_amount: deposit,
        balance_amount: balance,
        extra_characters: params.extraCharacters,
        extra_backgrounds: params.extraBackgrounds,
        addon_fee_each: addonFeeEach,
        status: 'pending_deposit',
        brief: params.brief,
        usage_type: params.usageType,
        revisions_used: 0,
        expires_at: expiresAt.toISOString(),
      };

      state.orders.unshift(order);
      state.order_events.push({
        id: uuid(),
        created_at: now.toISOString(),
        order_id: order.id,
        from_status: null,
        to_status: 'pending_deposit',
        actor_id: params.buyerId,
        note: 'Order created; awaiting deposit payment.',
      });

      if (hold) {
        hold.status = 'claimed';
        hold.claimed_order_id = order.id;
        hold.updated_at = now.toISOString();
      }

      for (const file of params.referenceFiles) {
        const dataUrl = await fileToDataUrl(file);
        state.order_assets.push({
          id: uuid(),
          created_at: now.toISOString(),
          order_id: order.id,
          kind: 'reference',
          storage_path: dataUrl,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: params.buyerId,
        });
      }

      writeDemoState(state);
      return order;
    }

    // Supabase mode: atomic RPC enforces capacity & server-side pricing
    const { data: orderData, error: rpcError } = await supabase.rpc(
      'create_commission_order',
      {
        p_product_id: params.productId,
        p_currency: params.currency,
        p_extra_characters: params.extraCharacters,
        p_extra_backgrounds: params.extraBackgrounds,
        p_usage_type: params.usageType,
        p_brief: params.brief,
      }
    );

    if (rpcError || !orderData) {
      throw new Error(rpcError?.message || 'Failed to create commission order.');
    }

    const order = orderData as Order;

    for (const file of params.referenceFiles) {
      const path = `${order.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error: upErr } = await supabase.storage
        .from('order-references')
        .upload(path, file);
      if (!upErr) {
        await supabase.from('order_assets').insert({
          order_id: order.id,
          kind: 'reference',
          storage_path: path,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: params.buyerId,
        });
      }
    }

    return order;
  },

  async createPaymentSession(params: {
    orderId: string;
    kind: PaymentKind;
    provider: PaymentProvider;
  }): Promise<{
    paymentId: string;
    providerRef: string;
    checkoutUrl: string;
    amount: number;
    currency: Currency;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find((o) => o.id === params.orderId);
      if (!order) throw new Error('Order not found.');
      if (params.provider === 'gcash' && order.currency !== 'PHP') {
        throw new Error('GCash is only available for PHP orders.');
      }
      const amount =
        params.kind === 'deposit' ? order.deposit_amount : order.balance_amount;
      const paymentId = uuid();
      const providerRef = `DEMO-${params.provider.toUpperCase()}-${paymentId.slice(0, 8).toUpperCase()}`;
      state.payments.push({
        id: paymentId,
        created_at: new Date().toISOString(),
        order_id: order.id,
        kind: params.kind,
        provider: params.provider,
        provider_ref: providerRef,
        amount,
        currency: order.currency,
        status: 'pending',
      });
      writeDemoState(state);
      return {
        paymentId,
        providerRef,
        checkoutUrl: `/checkout/mock?paymentId=${encodeURIComponent(paymentId)}&orderId=${encodeURIComponent(order.id)}&kind=${params.kind}&provider=${params.provider}&amount=${amount}&currency=${order.currency}`,
        amount,
        currency: order.currency,
      };
    }

    const token = await getAccessToken();
    const res = await fetch('/.netlify/functions/create-payment-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    const data = await parseJsonSafe(res, 'Could not start payment session.');
    if (!res.ok) throw new Error(data.error || 'Could not start payment session.');
    return data;
  },

  async simulateMockWebhook(params: {
    paymentId: string;
    orderId: string;
    outcome: 'paid' | 'failed';
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const payment = state.payments.find((p) => p.id === params.paymentId);
      if (!payment) throw new Error('Payment record not found.');
      if (payment.status === 'paid' && params.outcome === 'paid') return;

      payment.status = params.outcome;
      const order = state.orders.find((o) => o.id === payment.order_id);
      if (!order) throw new Error('Order not found.');

      if (params.outcome === 'paid') {
        const nextStatus: OrderStatus =
          payment.kind === 'deposit' ? 'deposit_paid' : 'completed';
        if (order.status !== nextStatus) {
          const prevStatus = order.status;
          order.status = nextStatus;
          order.expires_at = null;
          order.updated_at = new Date().toISOString();
          state.order_events.push({
            id: uuid(),
            created_at: new Date().toISOString(),
            order_id: order.id,
            from_status: prevStatus,
            to_status: nextStatus,
            actor_id: null,
            note:
              payment.kind === 'deposit'
                ? `Deposit confirmed via ${payment.provider.toUpperCase()} (${payment.provider_ref}).`
                : `Balance confirmed via ${payment.provider.toUpperCase()} (${payment.provider_ref}); final files unlocked.`,
          });
        }
        if (payment.kind === 'balance') {
          advanceDemoWaitlist(state);
        }
      }
      writeDemoState(state);
      return;
    }

    const res = await fetch('/.netlify/functions/payment-webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentId: params.paymentId,
        outcome: params.outcome,
      }),
    });
    const data = await parseJsonSafe(res, 'Payment confirmation failed.');
    if (!res.ok) throw new Error(data.error || 'Payment confirmation failed.');
  },

  async getBuyerOrders(buyerId: string): Promise<Order[]> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);
      return state.orders
        .filter((o) => o.buyer_id === buyerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('buyer_id', buyerId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Order[];
  },

  async getOrderDetail(orderId: string): Promise<{
    order: Order;
    product: Product | null;
    buyer: Profile | null;
    assets: OrderAsset[];
    events: OrderEvent[];
    messages: OrderMessage[];
    payments: Payment[];
  }> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);
      const order = state.orders.find((o) => o.id === orderId);
      if (!order) throw new Error('Order not found.');
      return {
        order,
        product: state.products.find((p) => p.id === order.product_id) || null,
        buyer: state.profiles.find((p) => p.id === order.buyer_id) || null,
        assets: state.order_assets.filter((a) => a.order_id === orderId),
        events: state.order_events
          .filter((e) => e.order_id === orderId)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
        messages: state.order_messages
          .filter((m) => m.order_id === orderId)
          .sort((a, b) => a.created_at.localeCompare(b.created_at)),
        payments: state.payments
          .filter((p) => p.order_id === orderId)
          .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      };
    }

    const [orderRes, assetsRes, eventsRes, msgsRes, paysRes] = await Promise.all([
      supabase.from('orders').select('*').eq('id', orderId).single(),
      supabase.from('order_assets').select('*').eq('order_id', orderId),
      supabase
        .from('order_events')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true }),
      supabase
        .from('order_messages')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: true }),
      supabase
        .from('payments')
        .select('*')
        .eq('order_id', orderId)
        .order('created_at', { ascending: false }),
    ]);

    if (orderRes.error || !orderRes.data) {
      throw new Error(orderRes.error?.message || 'Order not found.');
    }

    const order = orderRes.data as Order;
    const [prodRes, buyerRes] = await Promise.all([
      supabase.from('products').select('*').eq('id', order.product_id).maybeSingle(),
      supabase.from('profiles').select('*').eq('id', order.buyer_id).maybeSingle(),
    ]);

    return {
      order,
      product: (prodRes.data as Product) || null,
      buyer: (buyerRes.data as Profile) || null,
      assets: (assetsRes.data as OrderAsset[]) || [],
      events: (eventsRes.data as OrderEvent[]) || [],
      messages: (msgsRes.data as OrderMessage[]) || [],
      payments: (paysRes.data as Payment[]) || [],
    };
  },

  async approvePreview(orderId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find((o) => o.id === orderId);
      if (!order || order.status !== 'awaiting_approval') {
        throw new Error('Order is not awaiting approval.');
      }
      order.status = 'balance_due';
      order.updated_at = new Date().toISOString();
      state.order_events.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: orderId,
        from_status: 'awaiting_approval',
        to_status: 'balance_due',
        actor_id: order.buyer_id,
        note: 'Buyer approved preview; remaining balance due.',
      });
      writeDemoState(state);
      return;
    }

    const { error } = await supabase.rpc('approve_order_preview', {
      p_order_id: orderId,
    });
    if (error) throw new Error(error.message);
  },

  async requestRevision(orderId: string, senderId: string, note: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find((o) => o.id === orderId);
      const product = state.products.find((p) => p.id === order?.product_id);
      if (!order) throw new Error('Order not found.');
      if (product && order.revisions_used >= product.included_revisions) {
        throw new Error('All included revisions have been used.');
      }
      order.revisions_used += 1;
      order.status = 'in_progress';
      order.updated_at = new Date().toISOString();
      state.order_events.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: orderId,
        from_status: 'awaiting_approval',
        to_status: 'in_progress',
        actor_id: senderId,
        note: `Revision #${order.revisions_used} requested: ${note}`,
      });
      state.order_messages.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: orderId,
        sender_id: senderId,
        body: `Revision Request (#${order.revisions_used}): ${note}`,
      });
      writeDemoState(state);
      return;
    }

    await supabase.from('order_messages').insert({
      order_id: orderId,
      sender_id: senderId,
      body: `Revision Request: ${note}`,
    });
  },

  async sendOrderMessage(orderId: string, senderId: string, body: string): Promise<void> {
    if (!body.trim()) return;
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      state.order_messages.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: orderId,
        sender_id: senderId,
        body: body.trim(),
      });
      writeDemoState(state);
      return;
    }

    const { error } = await supabase.from('order_messages').insert({
      order_id: orderId,
      sender_id: senderId,
      body: body.trim(),
    });
    if (error) throw new Error(error.message);
  },

  async getAssetSignedUrl(asset: OrderAsset): Promise<string> {
    if (!isSupabaseConfigured || !supabase) {
      return asset.storage_path;
    }
    const bucket =
      asset.kind === 'reference'
        ? 'order-references'
        : asset.kind === 'preview'
        ? 'order-previews'
        : 'order-finals';
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(asset.storage_path, 3600);
    if (error || !data?.signedUrl) {
      throw new Error(error?.message || 'Unable to generate download URL.');
    }
    return data.signedUrl;
  },

  // --------------------------------------------------------------------------
  // Waitlist
  // --------------------------------------------------------------------------
  async getMyWaitlistEntries(userId: string): Promise<WaitlistEntry[]> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);
      return state.waitlist_entries.filter((w) => w.user_id === userId);
    }
    const { data } = await supabase
      .from('waitlist_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return (data as WaitlistEntry[]) || [];
  },

  async joinWaitlist(userId: string, productId: string): Promise<WaitlistEntry> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);
      const existing = state.waitlist_entries.find(
        (w) => w.user_id === userId && (w.status === 'waiting' || w.status === 'notified')
      );
      if (existing) return existing;

      const activeCount = state.waitlist_entries.filter(
        (w) => w.status === 'waiting' || w.status === 'notified'
      ).length;
      if (activeCount >= state.settings.max_waitlist_size) {
        throw new Error('Waitlist is currently full.');
      }

      const now = new Date().toISOString();
      const entry: WaitlistEntry = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        user_id: userId,
        product_id: productId,
        status: 'waiting',
      };
      state.waitlist_entries.push(entry);
      writeDemoState(state);
      return entry;
    }

    const { data, error } = await supabase.rpc('join_waitlist', {
      p_product_id: productId,
    });
    if (error || !data) throw new Error(error?.message || 'Could not join waitlist.');
    return data as WaitlistEntry;
  },

  async leaveWaitlist(entryId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const entry = state.waitlist_entries.find((w) => w.id === entryId);
      if (entry) {
        entry.status = 'cancelled';
        entry.updated_at = new Date().toISOString();
        advanceDemoWaitlist(state);
        writeDemoState(state);
      }
      return;
    }

    const { error } = await supabase
      .from('waitlist_entries')
      .update({ status: 'cancelled' })
      .eq('id', entryId);
    if (error) throw new Error(error.message);
  },

  // --------------------------------------------------------------------------
  // Contact Form
  // --------------------------------------------------------------------------
  async submitContactForm(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<{ mode: string }> {
    if (!isSupabaseConfigured) {
      return { mode: 'demo_log' };
    }
    const res = await fetch('/.netlify/functions/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not submit contact message.');
    return { mode: data.delivery || 'sent' };
  },

  // --------------------------------------------------------------------------
  // Admin Operations
  // --------------------------------------------------------------------------
  async adminGetOverviewData(): Promise<{
    orders: Order[];
    profiles: Profile[];
    waitlist: WaitlistEntry[];
    payments: Payment[];
  }> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      expireDemoState(state);
      return {
        orders: [...state.orders].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        profiles: [...state.profiles].sort((a, b) => b.created_at.localeCompare(a.created_at)),
        waitlist: [...state.waitlist_entries].sort((a, b) => a.created_at.localeCompare(b.created_at)),
        payments: [...state.payments].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      };
    }

    const [ordRes, profRes, waitRes, payRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('waitlist_entries').select('*').order('created_at', { ascending: true }),
      supabase.from('payments').select('*').order('created_at', { ascending: false }),
    ]);

    return {
      orders: (ordRes.data as Order[]) || [],
      profiles: (profRes.data as Profile[]) || [],
      waitlist: (waitRes.data as WaitlistEntry[]) || [],
      payments: (payRes.data as Payment[]) || [],
    };
  },

  async adminUpdateOrderStatus(params: {
    orderId: string;
    toStatus: OrderStatus;
    note: string;
    actorId: string;
    revisionsUsed?: number;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find((o) => o.id === params.orderId);
      if (!order) throw new Error('Order not found.');
      const fromStatus = order.status;
      order.status = params.toStatus;
      order.updated_at = new Date().toISOString();
      if (typeof params.revisionsUsed === 'number') {
        order.revisions_used = params.revisionsUsed;
      }
      state.order_events.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: order.id,
        from_status: fromStatus,
        to_status: params.toStatus,
        actor_id: params.actorId,
        note: params.note || `Status changed from ${fromStatus} to ${params.toStatus}.`,
      });
      if (['completed', 'cancelled', 'refunded'].includes(params.toStatus)) {
        advanceDemoWaitlist(state);
      }
      writeDemoState(state);
      return;
    }

    const { data: current } = await supabase
      .from('orders')
      .select('status')
      .eq('id', params.orderId)
      .single();

    const updatePayload: Record<string, unknown> = { status: params.toStatus };
    if (typeof params.revisionsUsed === 'number') {
      updatePayload.revisions_used = params.revisionsUsed;
    }

    const { error } = await supabase
      .from('orders')
      .update(updatePayload)
      .eq('id', params.orderId);
    if (error) throw new Error(error.message);

    await supabase.from('order_events').insert({
      order_id: params.orderId,
      from_status: current?.status || null,
      to_status: params.toStatus,
      actor_id: params.actorId,
      note: params.note || `Status updated to ${params.toStatus}.`,
    });

    if (['completed', 'cancelled', 'refunded'].includes(params.toStatus)) {
      await supabase.rpc('advance_waitlist');
    }
  },

  async adminUploadOrderAsset(params: {
    orderId: string;
    kind: 'preview' | 'final';
    file: File;
    uploadedBy: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const dataUrl = await fileToDataUrl(params.file);
      state.order_assets.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: params.orderId,
        kind: params.kind,
        storage_path: dataUrl,
        file_name: params.file.name,
        file_size: params.file.size,
        mime_type: params.file.type,
        uploaded_by: params.uploadedBy,
      });
      writeDemoState(state);
      return;
    }

    const bucket = params.kind === 'preview' ? 'order-previews' : 'order-finals';
    const path = `${params.orderId}/${Date.now()}-${params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, params.file);
    if (upErr) throw new Error(upErr.message);

    const { error: insErr } = await supabase.from('order_assets').insert({
      order_id: params.orderId,
      kind: params.kind,
      storage_path: path,
      file_name: params.file.name,
      file_size: params.file.size,
      mime_type: params.file.type,
      uploaded_by: params.uploadedBy,
    });
    if (insErr) throw new Error(insErr.message);
  },

  async adminIssueRefund(params: {
    orderId: string;
    actorId: string;
    note: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find((o) => o.id === params.orderId);
      if (!order) throw new Error('Order not found.');
      const prev = order.status;
      order.status = 'refunded';
      order.updated_at = new Date().toISOString();
      state.payments
        .filter((p) => p.order_id === order.id && p.status === 'paid')
        .forEach((p) => {
          p.status = 'refunded';
        });
      state.order_events.push({
        id: uuid(),
        created_at: new Date().toISOString(),
        order_id: order.id,
        from_status: prev,
        to_status: 'refunded',
        actor_id: params.actorId,
        note: params.note || 'Refund recorded by admin.',
      });
      advanceDemoWaitlist(state);
      writeDemoState(state);
      return;
    }

    await supabase
      .from('payments')
      .update({ status: 'refunded' })
      .eq('order_id', params.orderId)
      .eq('status', 'paid');

    await this.adminUpdateOrderStatus({
      orderId: params.orderId,
      toStatus: 'refunded',
      note: params.note || 'Refund recorded by admin.',
      actorId: params.actorId,
    });
  },

  async adminSaveProduct(input: Partial<Product> & { id?: string }): Promise<Product> {
    const cleanSlug = (input.slug || input.title || 'tier')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const now = new Date().toISOString();
      if (input.id) {
        const idx = state.products.findIndex((p) => p.id === input.id);
        if (idx === -1) throw new Error('Product not found.');
        const oldSlug = state.products[idx].slug;
        if (oldSlug !== cleanSlug) {
          state.slug_redirects.push({
            entity_type: 'product',
            old_slug: oldSlug,
            new_slug: cleanSlug,
          });
        }
        state.products[idx] = {
          ...state.products[idx],
          ...input,
          slug: cleanSlug,
          updated_at: now,
        };
        writeDemoState(state);
        return state.products[idx];
      }

      const created: Product = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        title: input.title || 'Untitled Tier',
        slug: cleanSlug,
        category_id: input.category_id || state.categories[0]?.id || '',
        seller_id: state.profiles.find((p) => p.role === 'admin')?.id || null,
        short_description: input.short_description || '',
        description: input.description || '',
        price_php: Number(input.price_php ?? 1500),
        price_usd: Number(input.price_usd ?? 28),
        deposit_percent: Number(input.deposit_percent ?? 50),
        included_revisions: Number(input.included_revisions ?? 2),
        turnaround_days: Number(input.turnaround_days ?? 7),
        terms: input.terms || '',
        status: input.status || 'draft',
        featured: Boolean(input.featured),
        seo_title: input.seo_title || `${input.title || 'Commission'} — Illustrative Insomniac`,
        seo_description: input.seo_description || input.short_description || '',
        cover_image_path: input.cover_image_path || `placeholder:${input.title || 'New Tier'}`,
        images: input.images || [],
        tag_ids: input.tag_ids || [],
      };
      state.products.unshift(created);
      writeDemoState(state);
      return created;
    }

    const payload = {
      title: input.title,
      slug: cleanSlug,
      category_id: input.category_id,
      short_description: input.short_description || '',
      description: input.description || '',
      price_php: Number(input.price_php ?? 1500),
      price_usd: Number(input.price_usd ?? 28),
      deposit_percent: Number(input.deposit_percent ?? 50),
      included_revisions: Number(input.included_revisions ?? 2),
      turnaround_days: Number(input.turnaround_days ?? 7),
      terms: input.terms || '',
      status: input.status || 'draft',
      featured: Boolean(input.featured),
      seo_title: input.seo_title || '',
      seo_description: input.seo_description || '',
      cover_image_path: input.cover_image_path || `placeholder:${input.title || 'Tier'}`,
    };

    let productId = input.id;
    let saved: Product;
    if (productId) {
      const { data, error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', productId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      saved = data as Product;
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert(payload)
        .select()
        .single();
      if (error) throw new Error(error.message);
      saved = data as Product;
      productId = saved.id;
    }

    if (Array.isArray(input.tag_ids)) {
      await supabase.from('product_tags').delete().eq('product_id', productId);
      if (input.tag_ids.length > 0) {
        await supabase.from('product_tags').insert(
          input.tag_ids.map((tagId) => ({ product_id: productId, tag_id: tagId }))
        );
      }
    }

    return saved;
  },

  async adminSaveCategory(input: Partial<Category>): Promise<Category> {
    const cleanSlug = (input.slug || input.name || 'category')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const now = new Date().toISOString();
      if (input.id) {
        const idx = state.categories.findIndex((c) => c.id === input.id);
        if (idx === -1) throw new Error('Category not found.');
        state.categories[idx] = { ...state.categories[idx], ...input, slug: cleanSlug, updated_at: now };
        writeDemoState(state);
        return state.categories[idx];
      }
      const created: Category = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        name: input.name || 'New Category',
        slug: cleanSlug,
        description: input.description || '',
        sort_order: Number(input.sort_order ?? state.categories.length + 1),
        seo_title: input.seo_title || '',
        seo_description: input.seo_description || '',
      };
      state.categories.push(created);
      writeDemoState(state);
      return created;
    }

    if (input.id) {
      const { data, error } = await supabase
        .from('categories')
        .update({ ...input, slug: cleanSlug })
        .eq('id', input.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Category;
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name: input.name,
        slug: cleanSlug,
        description: input.description || '',
        sort_order: Number(input.sort_order ?? 1),
        seo_title: input.seo_title || '',
        seo_description: input.seo_description || '',
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Category;
  },

  async adminDeleteCategory(categoryId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      if (state.products.some((p) => p.category_id === categoryId)) {
        throw new Error('Cannot delete a category that still has assigned products. Reassign products first.');
      }
      state.categories = state.categories.filter((c) => c.id !== categoryId);
      writeDemoState(state);
      return;
    }
    const { error } = await supabase.from('categories').delete().eq('id', categoryId);
    if (error) {
      throw new Error(
        error.message.includes('foreign key')
          ? 'Cannot delete a category in use. Reassign products first.'
          : error.message
      );
    }
  },

  async adminSaveTag(input: Partial<Tag>): Promise<Tag> {
    const cleanSlug = (input.slug || input.name || 'tag')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const now = new Date().toISOString();
      if (input.id) {
        const idx = state.tags.findIndex((t) => t.id === input.id);
        if (idx === -1) throw new Error('Tag not found.');
        state.tags[idx] = { ...state.tags[idx], name: input.name || state.tags[idx].name, slug: cleanSlug, updated_at: now };
        writeDemoState(state);
        return state.tags[idx];
      }
      const created: Tag = { id: uuid(), created_at: now, updated_at: now, name: input.name || 'Tag', slug: cleanSlug };
      state.tags.push(created);
      writeDemoState(state);
      return created;
    }

    if (input.id) {
      const { data, error } = await supabase
        .from('tags')
        .update({ name: input.name, slug: cleanSlug })
        .eq('id', input.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Tag;
    }

    const { data, error } = await supabase
      .from('tags')
      .insert({ name: input.name, slug: cleanSlug })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Tag;
  },

  async adminMergeTags(sourceTagId: string, targetTagId: string): Promise<void> {
    if (sourceTagId === targetTagId) throw new Error('Select two different tags to merge.');
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      state.products.forEach((p) => {
        if (p.tag_ids?.includes(sourceTagId)) {
          const set = new Set(p.tag_ids.filter((id) => id !== sourceTagId));
          set.add(targetTagId);
          p.tag_ids = Array.from(set);
        }
      });
      state.tags = state.tags.filter((t) => t.id !== sourceTagId);
      writeDemoState(state);
      return;
    }

    const { data: rows } = await supabase
      .from('product_tags')
      .select('product_id')
      .eq('tag_id', sourceTagId);

    for (const row of rows || []) {
      await supabase
        .from('product_tags')
        .upsert({ product_id: row.product_id, tag_id: targetTagId });
    }
    await supabase.from('tags').delete().eq('id', sourceTagId);
  },

  async adminDeleteTag(tagId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      state.products.forEach((p) => {
        p.tag_ids = (p.tag_ids || []).filter((id) => id !== tagId);
      });
      state.tags = state.tags.filter((t) => t.id !== tagId);
      writeDemoState(state);
      return;
    }
    const { error } = await supabase.from('tags').delete().eq('id', tagId);
    if (error) throw new Error(error.message);
  },

  async adminCreateUser(payload: {
    email: string;
    displayName: string;
    role: UserRole;
    temporaryPassword?: string;
    mode: 'invite' | 'password';
  }): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      if (state.profiles.some((p) => p.email.toLowerCase() === payload.email.trim().toLowerCase())) {
        throw new Error('A user with that email already exists.');
      }
      const now = new Date().toISOString();
      const user: Profile = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        display_name: payload.displayName || payload.email.split('@')[0],
        email: payload.email.trim().toLowerCase(),
        role: payload.role,
        preferred_currency: 'PHP',
        is_active: true,
      };
      state.profiles.unshift(user);
      if (payload.temporaryPassword) {
        state.passwords = {
          ...(state.passwords || {}),
          [user.email]: payload.temporaryPassword,
        };
      }
      writeDemoState(state);
      return user;
    }

    const token = await getAccessToken();
    const res = await fetch('/.netlify/functions/admin-users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create user.');
    return data.user as Profile;
  },

  async adminUpdateUser(
    userId: string,
    patch: Partial<Pick<Profile, 'role' | 'is_active' | 'display_name'>>
  ): Promise<Profile> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const idx = state.profiles.findIndex((p) => p.id === userId);
      if (idx === -1) throw new Error('User not found.');
      state.profiles[idx] = { ...state.profiles[idx], ...patch, updated_at: new Date().toISOString() };
      writeDemoState(state);
      return state.profiles[idx];
    }

    const token = await getAccessToken();
    const res = await fetch('/.netlify/functions/admin-users', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, ...patch }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update user.');
    return data.user as Profile;
  },

  async adminRemoveWaitlistEntry(entryId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const entry = state.waitlist_entries.find((w) => w.id === entryId);
      if (entry) {
        entry.status = 'cancelled';
        entry.updated_at = new Date().toISOString();
        advanceDemoWaitlist(state);
        writeDemoState(state);
      }
      return;
    }
    const { error } = await supabase
      .from('waitlist_entries')
      .update({ status: 'cancelled' })
      .eq('id', entryId);
    if (error) throw new Error(error.message);
    await supabase.rpc('advance_waitlist');
  },

  async adminSaveSettings(settings: SiteSettings): Promise<SiteSettings> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      state.settings = settings;
      advanceDemoWaitlist(state);
      writeDemoState(state);
      return state.settings;
    }

    const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
    const { error } = await supabase
      .from('site_settings')
      .upsert(rows, { onConflict: 'key' });
    if (error) throw new Error(error.message);
    return settings;
  },

  async adminTriggerRebuild(): Promise<{ triggered?: boolean; skipped?: boolean; reason?: string }> {
    if (!isSupabaseConfigured) {
      return { skipped: true, reason: 'Local demo mode' };
    }
    const token = await getAccessToken();
    const res = await fetch('/.netlify/functions/trigger-rebuild', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  // --------------------------------------------------------------------------
  // Tier Ratings & Reviews
  // --------------------------------------------------------------------------
  async submitProductReview(params: {
    productId: string;
    orderId: string;
    buyerId: string;
    buyerName?: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<ProductReview> {
    const rating = Math.min(5, Math.max(1, Math.round(params.rating)));
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const order = state.orders.find(
        (o) => o.id === params.orderId && o.buyer_id === params.buyerId
      );
      if (!order || order.status !== 'completed') {
        throw new Error('Only completed orders can be rated.');
      }
      const list = state.reviews ?? [...SEED_REVIEWS];
      const now = new Date().toISOString();
      const existingIdx = list.findIndex((r) => r.order_id === params.orderId);
      if (existingIdx >= 0) {
        list[existingIdx] = {
          ...list[existingIdx],
          rating,
          title: params.title.trim(),
          comment: params.comment.trim(),
          updated_at: now,
        };
        state.reviews = list;
        writeDemoState(state);
        return list[existingIdx];
      }

      const created: ProductReview = {
        id: uuid(),
        created_at: now,
        updated_at: now,
        product_id: params.productId,
        order_id: params.orderId,
        buyer_id: params.buyerId,
        buyer_name: params.buyerName || 'Verified Buyer',
        rating,
        title: params.title.trim(),
        comment: params.comment.trim(),
        is_published: true,
      };
      list.unshift(created);
      state.reviews = list;
      writeDemoState(state);
      return created;
    }

    const { data, error } = await supabase
      .from('product_reviews')
      .upsert(
        {
          product_id: params.productId,
          order_id: params.orderId,
          buyer_id: params.buyerId,
          rating,
          title: params.title.trim(),
          comment: params.comment.trim(),
          is_published: true,
        },
        { onConflict: 'order_id' }
      )
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as ProductReview;
  },

  async adminToggleReviewPublished(reviewId: string, isPublished: boolean): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const state = readDemoState();
      const list = state.reviews ?? [...SEED_REVIEWS];
      const target = list.find((r) => r.id === reviewId);
      if (target) {
        target.is_published = isPublished;
        target.updated_at = new Date().toISOString();
        state.reviews = list;
        writeDemoState(state);
      }
      return;
    }
    const { error } = await supabase
      .from('product_reviews')
      .update({ is_published: isPublished })
      .eq('id', reviewId);
    if (error) throw new Error(error.message);
  },
};
