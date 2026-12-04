import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import {
  CURRENCIES,
  formatCurrencyFromUSD,
  INTERNATIONAL_REGIONS,
  PRODUCTS as STATIC_PRODUCTS,
  type CurrencyCode,
  type Product,
} from '../data/catalog';
import {
  DEFAULT_WEBSITE_CONTENT,
  type WebsiteContentConfig,
} from '../data/siteContent';
import {
  CANONICAL_RECOLOUR_SHADES,
  type GarmentRegionId,
  type GeneratedPreviewRecord,
  type RecolourConfigSnapshot,
} from '../data/recolourLibrary';
import {
  DEFAULT_VIDEO_SHOWCASE,
  type VideoShowcaseSnapshot,
} from '../data/videoLibrary';
import { DEFAULT_WHATSAPP_CONFIG, type WhatsAppConfig } from '../config/whatsappConfig';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  addWishlistDoc,
  clearBagDocs,
  createEnquiryDoc,
  deleteBagDoc,
  ensureUserDocuments,
  isVerifiedAdminUser,
  removeWishlistDoc,
  saveUserProfileToFirestore,
  saveUserRegionPreferences,
  subscribeClientEnquiries,
  subscribeUserBag,
  subscribeUserWishlist,
  updateEnquiryStatusDoc,
  upsertBagDoc,
} from '../lib/firestoreStore';

export type AnalyticsEventType =
  | 'video_view'
  | 'video_complete'
  | 'collection_click'
  | 'product_view'
  | 'wishlist_add'
  | 'whatsapp_click'
  | 'bespoke_enquiry'
  | 'add_to_bag'
  | 'order_enquiry'
  | 'newsletter_subscribe'
  | 'currency_change';

export interface BagLineCustomisation {
  colour?: string;
  colourCode?: string;
  embellishment?: string;
  sleeve?: string;
  length?: string;
  notes?: string;
  garmentRegion?: GarmentRegionId;
  isAiPreview?: boolean;
  isCustomColourRequest?: boolean;
  previewReference?: string;
  requiresConfirmation?: boolean;
}

export interface BagLine {
  slug: string;
  size: string;
  qty: number;
  colour?: string;
  colourCode?: string;
  customisation?: BagLineCustomisation;
}

export interface ClientProfile {
  full_name: string;
  email: string;
  phone: string;
  country: string;
  address: string;
  language: 'en' | 'ar';
}

export interface EnquiryRecord {
  id: string;
  reference: string;
  kind: 'bespoke' | 'contact' | 'order' | 'wholesale';
  status: 'received' | 'in_review' | 'responded' | 'closed';
  created_at: string;
  details: Record<string, string>;
}

export interface ActiveProductContext {
  slug: string;
  name: string;
  colour: string;
  colourCode?: string;
  size: string;
  isCustomColourRequest?: boolean;
  previewReference?: string;
  garmentRegion?: string;
}

interface ToastState {
  title: string;
  description?: string;
}

export type CookiePreference = 'unset' | 'all' | 'essential';

const DEFAULT_RECOLOUR_CONFIG: RecolourConfigSnapshot = {
  enabled: true,
  allowCustomColours: true,
  model: 'gemini-3.1-flash-lite-image',
  hourlyRateLimit: 15,
  dailyLimit: 200,
  aiConfigured: false,
  estimatedCostPerImageUsd: 0.035,
  dailyUsageCount: 0,
  enabledColourNames: CANONICAL_RECOLOUR_SHADES.map((s) => s.name),
  productAllowedColours: {},
};

interface StoreContextValue {
  lines: BagLine[];
  bagCount: number;
  addToBag: (line: BagLine) => 'added' | 'capped' | 'blocked';
  setQty: (slug: string, size: string, qty: number, colour?: string) => void;
  removeFromBag: (slug: string, size: string, colour?: string) => void;
  clearBag: () => void;

  expressBuyLine: BagLine | null;
  setExpressBuyLine: (line: BagLine | null) => void;

  wishlist: string[];
  toggleWishlist: (slug: string) => void;
  isWishlisted: (slug: string) => boolean;

  recentlyViewed: string[];
  recordViewed: (slug: string) => void;

  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  isCompared: (slug: string) => boolean;
  clearCompare: () => void;

  regionCode: string;
  setRegionCode: (code: string) => void;

  currencyCode: CurrencyCode;
  setCurrencyCode: (code: CurrencyCode, manual?: boolean) => void;
  formatPrice: (usdAmount: number) => string;

  trackEvent: (eventType: AnalyticsEventType, metadata?: Record<string, string>) => void;

  isBagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;

  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;

  toast: ToastState | null;
  showToast: (title: string, description?: string) => void;

  profile: ClientProfile | null;
  authReady: boolean;
  firebaseUser: User | null;
  isAdminAccount: boolean;
  signInWithGoogle: () => Promise<void>;
  updateProfile: (next: Partial<ClientProfile>) => void;
  signOut: () => Promise<void>;

  enquiries: EnquiryRecord[];
  addEnquiry: (
    kind: EnquiryRecord['kind'],
    details: Record<string, string>,
    overrideReference?: string
  ) => EnquiryRecord;
  updateEnquiryStatus: (id: string, status: EnquiryRecord['status']) => void;

  activeProductContext: ActiveProductContext | null;
  setActiveProductContext: (ctx: ActiveProductContext | null) => void;

  whatsappConfig: WhatsAppConfig;
  updateWhatsAppConfig: (patch: Partial<WhatsAppConfig>) => void;
  resetWhatsAppConfig: () => void;

  cookiePreference: CookiePreference;
  setCookiePreference: (pref: CookiePreference) => void;

  recolourConfig: RecolourConfigSnapshot;
  refreshRecolourConfig: () => Promise<void>;
  previewMemoryCache: Record<string, GeneratedPreviewRecord>;
  cachePreviewRecord: (cacheKey: string, preview: GeneratedPreviewRecord) => void;

  videoConfig: VideoShowcaseSnapshot;
  refreshVideoConfig: () => Promise<void>;

  catalogProducts: Product[];
  catalogLoaded: boolean;
  getProductBySlugLive: (slug: string) => Product | undefined;
  getProductsByCategoryLive: (category: string) => Product[];
  refreshCatalog: () => Promise<void>;

  siteContent: WebsiteContentConfig;
  refreshSiteContent: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const BAG_KEY = 'maison-shamima-bag';
const WISHLIST_KEY = 'maison-shamima-wishlist';
const VIEWED_KEY = 'maison-shamima-recently-viewed';
const COMPARE_KEY = 'maison-shamima-compare';
const REGION_KEY = 'maison-shamima-region';
const CURRENCY_KEY = 'maison-shamima-currency';
const CURRENCY_MANUAL_KEY = 'maison-shamima-currency-manual';
const PROFILE_KEY = 'maison-shamima-profile';
const ENQUIRIES_KEY = 'maison-shamima-enquiries';
const WHATSAPP_KEY = 'maison-shamima-whatsapp-config-v2';
const LEGACY_WHATSAPP_KEY = 'maison-shamima-whatsapp-config';
const COOKIE_KEY = 'maison-shamima-cookie-pref';

function detectLocaleDefaultCurrency(regionFallback: CurrencyCode): CurrencyCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (/Dubai|Muscat/i.test(tz)) return 'AED';
    if (/Riyadh/i.test(tz)) return 'SAR';
    if (/Kuwait/i.test(tz)) return 'KWD';
    if (/Qatar/i.test(tz)) return 'QAR';
    if (/London/i.test(tz)) return 'GBP';
    if (/^Europe\//i.test(tz)) return 'EUR';
    if (/Kolkata|Calcutta/i.test(tz)) return 'INR';
    if (/^Australia\//i.test(tz)) return 'AUD';
  } catch {
    // Ignore Intl errors
  }
  return regionFallback;
}

function sameBagVariant(a: BagLine, slug: string, size: string, colour?: string) {
  return a.slug === slug && a.size === size && (a.colour ?? '') === (colour ?? '');
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<BagLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [regionCode, setRegionCodeState] = useState<string>('AE');
  const [currencyCode, setCurrencyCodeState] = useState<CurrencyCode>('USD');
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [whatsappConfig, setWhatsappConfig] = useState<WhatsAppConfig>(DEFAULT_WHATSAPP_CONFIG);
  const [cookiePreference, setCookiePreferenceState] = useState<CookiePreference>('unset');
  const [activeProductContext, setActiveProductContext] =
    useState<ActiveProductContext | null>(null);
  const [recolourConfig, setRecolourConfig] =
    useState<RecolourConfigSnapshot>(DEFAULT_RECOLOUR_CONFIG);
  const [previewMemoryCache, setPreviewMemoryCache] = useState<
    Record<string, GeneratedPreviewRecord>
  >({});
  const [videoConfig, setVideoConfig] =
    useState<VideoShowcaseSnapshot>(DEFAULT_VIDEO_SHOWCASE);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(STATIC_PRODUCTS);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [siteContent, setSiteContent] = useState<WebsiteContentConfig>(DEFAULT_WEBSITE_CONTENT);
  const [expressBuyLine, setExpressBuyLine] = useState<BagLine | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const linesRef = useRef<BagLine[]>(lines);
  linesRef.current = lines;
  const wishlistRef = useRef<string[]>(wishlist);
  wishlistRef.current = wishlist;
  const regionRef = useRef<string>(regionCode);
  regionRef.current = regionCode;
  const currencyRef = useRef<CurrencyCode>(currencyCode);
  currencyRef.current = currencyCode;
  const catalogProductsRef = useRef<Product[]>(catalogProducts);
  catalogProductsRef.current = catalogProducts;

  const refreshRecolourConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/recolour/config');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = (await res.json()) as {
        ok?: boolean;
        config?: RecolourConfigSnapshot;
      };
      if (data.ok && data.config) {
        setRecolourConfig(data.config);
      }
    } catch {
      // Offline or Vite-only static fallback
    }
  }, []);

  const refreshVideoConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/videos/config');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = (await res.json()) as {
        ok?: boolean;
        config?: VideoShowcaseSnapshot;
      };
      if (data.ok && data.config) {
        setVideoConfig(data.config);
      }
    } catch {
      // Offline or Vite-only static fallback
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront/catalog');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = (await res.json()) as {
        ok?: boolean;
        products?: Product[];
      };
      if (data.ok && Array.isArray(data.products)) {
        setCatalogProducts(data.products);
        setCatalogLoaded(true);
      }
    } catch {
      // Static fallback preserved
    }
  }, []);

  const refreshSiteContent = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront/content');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) return;
      const data = (await res.json()) as {
        ok?: boolean;
        content?: WebsiteContentConfig;
      };
      if (data.ok && data.content) {
        setSiteContent(data.content);
        if (data.content.contactDetails?.whatsappNumber) {
          setWhatsappConfig((prev) => ({
            ...prev,
            contactNumber: data.content!.contactDetails.whatsappNumber,
          }));
        }
      }
    } catch {
      // Default fallback preserved
    }
  }, []);

  useEffect(() => {
    void refreshRecolourConfig();
    void refreshVideoConfig();
    void refreshCatalog();
    void refreshSiteContent();
  }, [refreshRecolourConfig, refreshVideoConfig, refreshCatalog, refreshSiteContent]);

  useEffect(() => {
    try {
      const savedBag = localStorage.getItem(BAG_KEY);
      if (savedBag) setLines(JSON.parse(savedBag));

      const savedWishlist = localStorage.getItem(WISHLIST_KEY);
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));

      const savedViewed = localStorage.getItem(VIEWED_KEY);
      if (savedViewed) setRecentlyViewed(JSON.parse(savedViewed));

      const savedCompare = localStorage.getItem(COMPARE_KEY);
      if (savedCompare) setCompareSlugs(JSON.parse(savedCompare));

      const savedRegion = localStorage.getItem(REGION_KEY);
      let activeRegionCode = 'AE';
      if (savedRegion && INTERNATIONAL_REGIONS.some((r) => r.code === savedRegion)) {
        setRegionCodeState(savedRegion);
        activeRegionCode = savedRegion;
      }

      const savedCurrency = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
      const validCurrency = savedCurrency && CURRENCIES.some((c) => c.code === savedCurrency);
      if (validCurrency && savedCurrency) {
        setCurrencyCodeState(savedCurrency);
      } else if (savedRegion) {
        const reg = INTERNATIONAL_REGIONS.find((r) => r.code === activeRegionCode);
        setCurrencyCodeState(reg?.defaultCurrency ?? 'USD');
      } else {
        setCurrencyCodeState(detectLocaleDefaultCurrency('USD'));
      }

      const savedProfile = localStorage.getItem(PROFILE_KEY);
      if (savedProfile) setProfile(JSON.parse(savedProfile));

      const savedEnquiries = localStorage.getItem(ENQUIRIES_KEY);
      if (savedEnquiries) setEnquiries(JSON.parse(savedEnquiries));

      try {
        localStorage.removeItem(LEGACY_WHATSAPP_KEY);
      } catch {
        // Ignore legacy storage cleanup errors
      }
      const savedWa = localStorage.getItem(WHATSAPP_KEY);
      if (savedWa) {
        const parsed = JSON.parse(savedWa);
        setWhatsappConfig({
          ...DEFAULT_WHATSAPP_CONFIG,
          ...parsed,
          enabledPages: {
            ...DEFAULT_WHATSAPP_CONFIG.enabledPages,
            ...(parsed?.enabledPages ?? {}),
          },
        });
      }

      const savedCookie = localStorage.getItem(COOKIE_KEY) as CookiePreference | null;
      if (savedCookie === 'all' || savedCookie === 'essential') {
        setCookiePreferenceState(savedCookie);
      }
    } catch {
      // Ignore storage read issues
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    let unsubWishlist: (() => void) | undefined;
    let unsubBag: (() => void) | undefined;
    let unsubEnquiries: (() => void) | undefined;
    let cancelled = false;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubWishlist) {
        unsubWishlist();
        unsubWishlist = undefined;
      }
      if (unsubBag) {
        unsubBag();
        unsubBag = undefined;
      }
      if (unsubEnquiries) {
        unsubEnquiries();
        unsubEnquiries = undefined;
      }

      if (!user || !user.emailVerified) {
        setFirebaseUser(null);
        setAuthReady(true);
        return;
      }

      setFirebaseUser(user);
      setAuthReady(true);

      const savedLang = (() => {
        try {
          return localStorage.getItem('maison-shamima-lang') === 'ar' ? 'ar' : 'en';
        } catch {
          return 'en';
        }
      })();

      try {
        const hydratedUser = await ensureUserDocuments(user, {
          language: savedLang,
          regionCode: regionRef.current,
          currencyCode: currencyRef.current,
        });
        if (cancelled) return;

        setProfile(hydratedUser.profile);
        setRegionCodeState(hydratedUser.regionCode);
        setCurrencyCodeState(hydratedUser.currencyCode);
        try {
          localStorage.setItem(PROFILE_KEY, JSON.stringify(hydratedUser.profile));
        } catch {
          // Ignore storage issues
        }

        // Sync any guest bag or wishlist items into Firestore on sign-in
        const guestWishlist = [...wishlistRef.current];
        const guestLines = [...linesRef.current];
        if (guestWishlist.length > 0) {
          await Promise.all(
            guestWishlist.map((slug) => addWishlistDoc(user.uid, slug).catch(() => {}))
          );
        }
        if (guestLines.length > 0) {
          await Promise.all(
            guestLines.map((line) => upsertBagDoc(user.uid, line).catch(() => {}))
          );
        }

        if (cancelled) return;

        try {
          unsubWishlist = subscribeUserWishlist(user.uid, (slugs) => {
            setWishlist(slugs);
          });
          unsubBag = subscribeUserBag(user.uid, (syncedLines) => {
            setLines(syncedLines);
          });
          unsubEnquiries = subscribeClientEnquiries(
            user.uid,
            isVerifiedAdminUser(user),
            (records) => {
              setEnquiries(records);
            }
          );
        } catch (err) {
          console.warn('Cloud subscription fallback active:', err);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn('Cloud profile hydration fallback active:', err);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (unsubWishlist) unsubWishlist();
      if (unsubBag) unsubBag();
      if (unsubEnquiries) unsubEnquiries();
    };
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated || firebaseUser) return;
    try {
      localStorage.setItem(BAG_KEY, JSON.stringify(lines));
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
      localStorage.setItem(VIEWED_KEY, JSON.stringify(recentlyViewed));
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareSlugs));
      localStorage.setItem(ENQUIRIES_KEY, JSON.stringify(enquiries));
      localStorage.setItem(WHATSAPP_KEY, JSON.stringify(whatsappConfig));
    } catch {
      // Ignore
    }
  }, [
    lines,
    wishlist,
    recentlyViewed,
    compareSlugs,
    enquiries,
    whatsappConfig,
    hydrated,
    firebaseUser,
  ]);

  const showToast = useCallback((title: string, description?: string) => {
    setToast({ title, description });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const trackEvent = useCallback(
    (eventType: AnalyticsEventType, metadata?: Record<string, string>) => {
      try {
        void fetch('/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ eventType, metadata: metadata ?? {} }),
        }).catch(() => {});
      } catch {
        // Ignore network errors for non-blocking analytics
      }
    },
    []
  );

  const addToBag = useCallback(
    (item: BagLine): 'added' | 'capped' | 'blocked' => {
      const product = catalogProductsRef.current.find((p) => p.slug === item.slug);
      if (
        product &&
        (product.status === 'out_of_stock' ||
          (typeof product.stockQty === 'number' && product.stockQty <= 0))
      ) {
        showToast('Currently Out of Stock', product.name);
        return 'blocked';
      }

      const hasStockCap = typeof product?.stockQty === 'number';
      const maxStock = hasStockCap
        ? Math.min(50, Math.max(0, product!.stockQty!))
        : 50;

      const currentLines = linesRef.current;
      const otherVariantsQty = currentLines
        .filter(
          (x) =>
            x.slug === item.slug &&
            !sameBagVariant(x, item.slug, item.size, item.colour)
        )
        .reduce((sum, x) => sum + x.qty, 0);
      const existing = currentLines.find((x) =>
        sameBagVariant(x, item.slug, item.size, item.colour)
      );
      const availableForVariant = Math.max(0, maxStock - otherVariantsQty);

      if (existing && existing.qty >= availableForVariant) {
        showToast(
          'Maximum atelier stock in bag',
          product ? `${product.name} (${maxStock} available)` : undefined
        );
        return 'blocked';
      }
      if (!existing && availableForVariant <= 0) {
        showToast(
          'Maximum atelier stock in bag',
          product ? `${product.name} (${maxStock} available)` : undefined
        );
        return 'blocked';
      }

      const requestedQty = Math.max(1, item.qty);
      const targetQty = existing
        ? Math.min(availableForVariant, existing.qty + requestedQty)
        : Math.min(availableForVariant, requestedQty);
      const wasClamped = existing
        ? targetQty < existing.qty + requestedQty
        : targetQty < requestedQty;

      const mergedItem: BagLine = existing
        ? {
            ...existing,
            qty: targetQty,
            colourCode: item.colourCode ?? existing.colourCode,
            customisation: item.customisation ?? existing.customisation,
          }
        : {
            ...item,
            qty: targetQty,
          };

      setLines((prev) => {
        const idx = prev.findIndex((x) =>
          sameBagVariant(x, item.slug, item.size, item.colour)
        );
        if (idx === -1) return [...prev, mergedItem];
        return prev.map((x, i) => (i === idx ? mergedItem : x));
      });

      if (firebaseUser?.emailVerified) {
        void upsertBagDoc(firebaseUser.uid, mergedItem).catch((err) =>
          console.warn('Bag item saved locally (cloud sync deferred):', err)
        );
      }
      trackEvent('add_to_bag', {
        slug: item.slug,
        size: item.size,
        colour: item.colour || 'Signature',
      });

      if (wasClamped) {
        showToast(
          'Adjusted to available atelier stock',
          product ? `${product.name} · Qty ${targetQty}` : undefined
        );
        return 'capped';
      }
      return 'added';
    },
    [trackEvent, firebaseUser, showToast]
  );

  const setQty = useCallback(
    (slug: string, size: string, qty: number, colour?: string) => {
      const product = catalogProductsRef.current.find((p) => p.slug === slug);
      const hasStockCap = typeof product?.stockQty === 'number';
      const maxStock =
        product?.status === 'out_of_stock'
          ? 0
          : hasStockCap
            ? Math.min(50, Math.max(0, product!.stockQty!))
            : 50;

      const currentLines = linesRef.current;
      const otherVariantsQty = currentLines
        .filter((x) => x.slug === slug && !sameBagVariant(x, slug, size, colour))
        .reduce((sum, x) => sum + x.qty, 0);
      const availableForVariant = Math.max(1, maxStock - otherVariantsQty);

      if (qty > availableForVariant && hasStockCap && product) {
        showToast(
          'Maximum atelier stock reached',
          `${product.name} (${maxStock} available)`
        );
      }

      const clampedQty = Math.min(availableForVariant, Math.max(1, qty));
      const existing = currentLines.find((x) =>
        sameBagVariant(x, slug, size, colour)
      );
      const updatedLine: BagLine | null = existing
        ? { ...existing, qty: clampedQty }
        : null;

      setLines((prev) =>
        prev.map((x) => {
          if (!sameBagVariant(x, slug, size, colour)) return x;
          return { ...x, qty: clampedQty };
        })
      );
      if (firebaseUser?.emailVerified && updatedLine) {
        void upsertBagDoc(firebaseUser.uid, updatedLine).catch((err) =>
          console.warn('Bag quantity saved locally (cloud sync deferred):', err)
        );
      }
    },
    [firebaseUser, showToast]
  );

  const removeFromBag = useCallback(
    (slug: string, size: string, colour?: string) => {
      setLines((prev) =>
        prev.filter((x) => !sameBagVariant(x, slug, size, colour))
      );
      if (firebaseUser?.emailVerified) {
        void deleteBagDoc(firebaseUser.uid, slug, size, colour).catch((err) =>
          console.warn('Bag item removal saved locally:', err)
        );
      }
    },
    [firebaseUser]
  );

  const clearBag = useCallback(() => {
    setLines([]);
    if (firebaseUser?.emailVerified) {
      void clearBagDocs(firebaseUser.uid).catch((err) =>
        console.warn('Bag cleared locally (cloud sync deferred):', err)
      );
    }
  }, [firebaseUser]);

  const toggleWishlist = useCallback(
    (slug: string) => {
      const exists = wishlistRef.current.includes(slug);
      setWishlist((prev) => {
        const has = prev.includes(slug);
        if (!has) {
          trackEvent('wishlist_add', { slug });
          return [...prev, slug];
        }
        return prev.filter((s) => s !== slug);
      });
      if (firebaseUser?.emailVerified) {
        const op = exists
          ? removeWishlistDoc(firebaseUser.uid, slug)
          : addWishlistDoc(firebaseUser.uid, slug);
        void op.catch((err) => {
          console.warn('Wishlist saved locally (cloud sync deferred):', err);
        });
      }
    },
    [trackEvent, firebaseUser]
  );

  const isWishlisted = useCallback(
    (slug: string) => wishlist.includes(slug),
    [wishlist]
  );

  const recordViewed = useCallback(
    (slug: string) => {
      setRecentlyViewed((prev) => {
        const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 6);
        return next;
      });
      trackEvent('product_view', { slug });
    },
    [trackEvent]
  );

  const toggleCompare = useCallback(
    (slug: string) => {
      setCompareSlugs((prev) => {
        if (prev.includes(slug)) {
          return prev.filter((s) => s !== slug);
        }
        if (prev.length >= 3) {
          showToast('Comparison limit reached', 'You can compare up to 3 creations.');
          return prev;
        }
        return [...prev, slug];
      });
    },
    [showToast]
  );

  const isCompared = useCallback(
    (slug: string) => compareSlugs.includes(slug),
    [compareSlugs]
  );

  const clearCompare = useCallback(() => setCompareSlugs([]), []);

  const setCurrencyCode = useCallback(
    (code: CurrencyCode, manual = true) => {
      if (!CURRENCIES.some((c) => c.code === code)) return;
      setCurrencyCodeState(code);
      try {
        localStorage.setItem(CURRENCY_KEY, code);
        if (manual) localStorage.setItem(CURRENCY_MANUAL_KEY, '1');
      } catch {
        // Ignore
      }
      if (firebaseUser?.emailVerified) {
        void saveUserRegionPreferences(firebaseUser.uid, regionRef.current, code).catch(
          () => {}
        );
      }
      if (manual) {
        trackEvent('currency_change', { currency: code });
      }
    },
    [trackEvent, firebaseUser]
  );

  const setRegionCode = useCallback(
    (code: string) => {
      setRegionCodeState(code);
      try {
        localStorage.setItem(REGION_KEY, code);
        const manualCurrency = localStorage.getItem(CURRENCY_MANUAL_KEY) === '1';
        let targetCurrency = currencyRef.current;
        if (!manualCurrency) {
          const regionObj = INTERNATIONAL_REGIONS.find((r) => r.code === code);
          if (regionObj) {
            targetCurrency = regionObj.defaultCurrency;
            setCurrencyCode(regionObj.defaultCurrency, false);
          }
        }
        if (firebaseUser?.emailVerified) {
          void saveUserRegionPreferences(firebaseUser.uid, code, targetCurrency).catch(
            () => {}
          );
        }
      } catch {
        // Ignore
      }
    },
    [setCurrencyCode, firebaseUser]
  );

  const formatPrice = useCallback(
    (usdAmount: number) => formatCurrencyFromUSD(usdAmount, currencyCode),
    [currencyCode]
  );

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    if (!credential.user.emailVerified) {
      throw new Error('Please verify your Google account email address before continuing.');
    }
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<ClientProfile>) => {
      setProfile((prev) => {
        const next: ClientProfile = {
          full_name: prev?.full_name ?? '',
          email: prev?.email ?? '',
          phone: prev?.phone ?? '',
          country: prev?.country ?? '',
          address: prev?.address ?? '',
          language: prev?.language ?? 'en',
          ...patch,
        };
        try {
          localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        if (firebaseUser?.emailVerified) {
          void saveUserProfileToFirestore(
            firebaseUser.uid,
            next,
            regionRef.current,
            currencyRef.current
          ).catch((err) => {
            console.warn('Profile saved locally (cloud sync deferred):', err);
            showToast('Profile saved on this device', 'Cloud sync will retry on next connection.');
          });
        }
        return next;
      });
    },
    [firebaseUser, showToast]
  );

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setFirebaseUser(null);
    setProfile(null);
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const addEnquiry = useCallback(
    (
      kind: EnquiryRecord['kind'],
      details: Record<string, string>,
      overrideReference?: string
    ) => {
      const reference =
        overrideReference ||
        `SHM-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Date.now().toString().slice(-4)}`;
      const record: EnquiryRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        reference,
        kind,
        status: 'received',
        created_at: new Date().toISOString(),
        details,
      };
      setEnquiries((prev) => [record, ...prev]);
      if (firebaseUser?.emailVerified) {
        void createEnquiryDoc(firebaseUser.uid, record).catch((err) =>
          console.warn('Enquiry recorded via storefront API (cloud mirror deferred):', err)
        );
      }
      const channel = (details.channel || '').toLowerCase();
      if (kind !== 'order') {
        void fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            kind: channel.includes('whatsapp') ? 'chat' : kind,
            reference,
            name: details.name || '',
            email: details.email || '',
            phone: details.phone || '',
            country: details.country || details.region || '',
            garment: details.garment || '',
            subject: details.occasion || details.channel || kind,
            message: details.message || `Shade: ${details.shade || 'Atelier default'} · Size: ${details.size || 'Confirm'}`,
            details,
          }),
        }).catch(() => {});
      }
      if (kind === 'order') {
        trackEvent('order_enquiry', { reference, subtotal: details.subtotal || '' });
      } else if (channel.includes('whatsapp')) {
        trackEvent('whatsapp_click', { garment: details.garment || 'general' });
      } else {
        trackEvent('bespoke_enquiry', { kind, garment: details.garment || '' });
      }
      return record;
    },
    [trackEvent, firebaseUser]
  );

  const updateEnquiryStatus = useCallback(
    (id: string, status: EnquiryRecord['status']) => {
      setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
      if (firebaseUser && isVerifiedAdminUser(firebaseUser)) {
        void updateEnquiryStatusDoc(id, status).catch((err) =>
          console.warn('Enquiry status sync deferred:', err)
        );
      }
    },
    [firebaseUser]
  );

  const updateWhatsAppConfig = useCallback((patch: Partial<WhatsAppConfig>) => {
    setWhatsappConfig((prev) => ({
      ...prev,
      ...patch,
      enabledPages: patch.enabledPages
        ? { ...prev.enabledPages, ...patch.enabledPages }
        : prev.enabledPages,
    }));
  }, []);

  const resetWhatsAppConfig = useCallback(() => {
    setWhatsappConfig(DEFAULT_WHATSAPP_CONFIG);
  }, []);

  const setCookiePreference = useCallback((pref: CookiePreference) => {
    setCookiePreferenceState(pref);
    try {
      localStorage.setItem(COOKIE_KEY, pref);
    } catch {
      // Ignore
    }
  }, []);

  const cachePreviewRecord = useCallback(
    (cacheKey: string, preview: GeneratedPreviewRecord) => {
      setPreviewMemoryCache((prev) => ({
        ...prev,
        [cacheKey]: preview,
      }));
    },
    []
  );

  const bagCount = useMemo(
    () => lines.reduce((sum, item) => sum + item.qty, 0),
    [lines]
  );

  const isAdminAccount = useMemo(
    () => isVerifiedAdminUser(firebaseUser),
    [firebaseUser]
  );

  const getProductBySlugLive = useCallback(
    (slug: string) => catalogProducts.find((p) => p.slug === slug),
    [catalogProducts]
  );

  const getProductsByCategoryLive = useCallback(
    (category: string) => catalogProducts.filter((p) => p.category === category),
    [catalogProducts]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      lines,
      bagCount,
      addToBag,
      setQty,
      removeFromBag,
      clearBag,
      expressBuyLine,
      setExpressBuyLine,
      wishlist,
      toggleWishlist,
      isWishlisted,
      recentlyViewed,
      recordViewed,
      compareSlugs,
      toggleCompare,
      isCompared,
      clearCompare,
      regionCode,
      setRegionCode,
      currencyCode,
      setCurrencyCode,
      formatPrice,
      trackEvent,
      isBagOpen,
      openBag: () => setIsBagOpen(true),
      closeBag: () => setIsBagOpen(false),
      isSearchOpen,
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      toast,
      showToast,
      profile,
      authReady,
      firebaseUser,
      isAdminAccount,
      signInWithGoogle,
      updateProfile,
      signOut,
      enquiries,
      addEnquiry,
      updateEnquiryStatus,
      activeProductContext,
      setActiveProductContext,
      whatsappConfig,
      updateWhatsAppConfig,
      resetWhatsAppConfig,
      cookiePreference,
      setCookiePreference,
      recolourConfig,
      refreshRecolourConfig,
      previewMemoryCache,
      cachePreviewRecord,
      videoConfig,
      refreshVideoConfig,
      catalogProducts,
      catalogLoaded,
      getProductBySlugLive,
      getProductsByCategoryLive,
      refreshCatalog,
      siteContent,
      refreshSiteContent,
    }),
    [
      lines,
      bagCount,
      addToBag,
      setQty,
      removeFromBag,
      clearBag,
      expressBuyLine,
      wishlist,
      toggleWishlist,
      isWishlisted,
      recentlyViewed,
      recordViewed,
      compareSlugs,
      toggleCompare,
      isCompared,
      clearCompare,
      regionCode,
      setRegionCode,
      currencyCode,
      setCurrencyCode,
      formatPrice,
      trackEvent,
      isBagOpen,
      isSearchOpen,
      toast,
      showToast,
      profile,
      authReady,
      firebaseUser,
      isAdminAccount,
      signInWithGoogle,
      updateProfile,
      signOut,
      enquiries,
      addEnquiry,
      updateEnquiryStatus,
      activeProductContext,
      whatsappConfig,
      updateWhatsAppConfig,
      resetWhatsAppConfig,
      cookiePreference,
      setCookiePreference,
      recolourConfig,
      refreshRecolourConfig,
      previewMemoryCache,
      cachePreviewRecord,
      videoConfig,
      refreshVideoConfig,
      catalogProducts,
      catalogLoaded,
      getProductBySlugLive,
      getProductsByCategoryLive,
      refreshCatalog,
      siteContent,
      refreshSiteContent,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
