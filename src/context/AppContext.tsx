import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  DEFAULT_SITE_SETTINGS,
  SEED_CATEGORIES,
  SEED_PORTFOLIO,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_TAGS,
} from '../data/seed';
import { detectDefaultCurrency } from '../lib/currency';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { dataService } from '../services/dataService';
import type {
  CapacitySummary,
  Category,
  Currency,
  PortfolioItem,
  Product,
  ProductReview,
  Profile,
  SiteSettings,
  SlugRedirect,
  Tag,
  WaitlistEntry,
} from '../types';

export interface CatalogSnapshot {
  categories: Category[];
  tags: Tag[];
  products: Product[];
  reviews?: ProductReview[];
  portfolioItems: PortfolioItem[];
  settings: SiteSettings;
  redirects: SlugRedirect[];
}

interface AppContextValue {
  user: Profile | null;
  authLoading: boolean;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  categories: Category[];
  tags: Tag[];
  products: Product[];
  reviews: ProductReview[];
  portfolioItems: PortfolioItem[];
  settings: SiteSettings;
  redirects: SlugRedirect[];
  capacity: CapacitySummary;
  myWaitlist: WaitlistEntry[];
  catalogLoading: boolean;
  isDemoBackend: boolean;
  refreshAll: () => Promise<void>;
  refreshSession: () => Promise<Profile | null>;
}

const DEFAULT_CAPACITY: CapacitySummary = {
  commissions_open: true,
  max_active_commissions: 2,
  active_count: 1,
  active_orders: 1,
  active_holds: 0,
  is_full: false,
  waitlist_count: 0,
  max_waitlist_size: 2,
  waitlist_full: false,
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({
  children,
  initialCatalog,
}: {
  children: React.ReactNode;
  initialCatalog?: CatalogSnapshot;
}) {
  const [user, setUser] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(typeof window !== 'undefined');
  const [currency, setCurrencyState] = useState<Currency>(() =>
    typeof window !== 'undefined' ? detectDefaultCurrency() : 'PHP'
  );

  const [categories, setCategories] = useState<Category[]>(
    initialCatalog?.categories || SEED_CATEGORIES
  );
  const [tags, setTags] = useState<Tag[]>(initialCatalog?.tags || SEED_TAGS);
  const [products, setProducts] = useState<Product[]>(
    initialCatalog?.products || SEED_PRODUCTS
  );
  const [reviews, setReviews] = useState<ProductReview[]>(
    initialCatalog?.reviews || SEED_REVIEWS
  );
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>(
    initialCatalog?.portfolioItems || SEED_PORTFOLIO
  );
  const [settings, setSettings] = useState<SiteSettings>(
    initialCatalog?.settings || DEFAULT_SITE_SETTINGS
  );
  const [redirects, setRedirects] = useState<SlugRedirect[]>(
    initialCatalog?.redirects || []
  );
  const [capacity, setCapacity] = useState<CapacitySummary>(DEFAULT_CAPACITY);
  const [myWaitlist, setMyWaitlist] = useState<WaitlistEntry[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(false);

  const refreshSession = useCallback(async () => {
    try {
      const profile = await dataService.getCurrentProfile();
      setUser(profile);
      if (profile?.preferred_currency) {
        setCurrencyState(profile.preferred_currency);
        window.localStorage.setItem('ii_currency', profile.preferred_currency);
      }
      if (profile) {
        const entries = await dataService.getMyWaitlistEntries(profile.id);
        setMyWaitlist(entries);
      } else {
        setMyWaitlist([]);
      }
      return profile;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [catalog, cap] = await Promise.all([
        dataService.getPublicCatalog(false),
        dataService.getCapacitySummary(),
      ]);
      setCategories(catalog.categories);
      setTags(catalog.tags);
      setProducts(catalog.products);
      setReviews(catalog.reviews);
      setPortfolioItems(catalog.portfolioItems);
      setSettings(catalog.settings);
      setRedirects(catalog.redirects);
      setCapacity(cap);

      const profile = await dataService.getCurrentProfile();
      setUser(profile);
      if (profile) {
        const entries = await dataService.getMyWaitlistEntries(profile.id);
        setMyWaitlist(entries);
      } else {
        setMyWaitlist([]);
      }
    } finally {
      setCatalogLoading(false);
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      refreshSession();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refreshSession]);

  // Auto-detect currency via Netlify geo header if not saved
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem('ii_currency');
    if (saved) return;
    fetch('/.netlify/functions/geo-currency')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.currency === 'PHP' || data?.currency === 'USD') {
          setCurrencyState(data.currency);
          window.localStorage.setItem('ii_currency', data.currency);
        }
      })
      .catch(() => {
        // Fallback already handled by detectDefaultCurrency()
      });
  }, []);

  const setCurrency = useCallback(
    (next: Currency) => {
      setCurrencyState(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('ii_currency', next);
      }
      if (user) {
        dataService
          .updateProfile(user.id, { preferred_currency: next })
          .then((updated) => setUser(updated))
          .catch(() => {});
      }
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        currency,
        setCurrency,
        categories,
        tags,
        products,
        reviews,
        portfolioItems,
        settings,
        redirects,
        capacity,
        myWaitlist,
        catalogLoading,
        isDemoBackend: dataService.isDemoBackend(),
        refreshAll,
        refreshSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
