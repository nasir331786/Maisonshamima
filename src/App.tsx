import React, { lazy, Suspense, useEffect } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react';
import { LanguageProvider, useLang } from './context/LanguageContext';
import { StoreProvider, useStore } from './context/StoreContext';
import { getCollectionBySlug } from './data/catalog';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CookieConsentBar } from './components/CookieConsentBar';
import { WhatsAppFloatingButton } from './components/WhatsAppFloatingButton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';

const ShopPage = lazy(() =>
  import('./pages/ShopPage').then((m) => ({ default: m.ShopPage }))
);
const NewArrivalsPage = lazy(() =>
  import('./pages/NewArrivalsPage').then((m) => ({ default: m.NewArrivalsPage }))
);
const CollectionPage = lazy(() =>
  import('./pages/CollectionPage').then((m) => ({ default: m.CollectionPage }))
);
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((m) => ({ default: m.ProductPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const OurStoryPage = lazy(() =>
  import('./pages/OurStoryPage').then((m) => ({ default: m.OurStoryPage }))
);
const CraftsmanshipPage = lazy(() =>
  import('./pages/CraftsmanshipPage').then((m) => ({ default: m.CraftsmanshipPage }))
);
const BespokePage = lazy(() =>
  import('./pages/BespokePage').then((m) => ({ default: m.BespokePage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const BagPage = lazy(() =>
  import('./pages/BagPage').then((m) => ({ default: m.BagPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPages').then((m) => ({ default: m.AccountPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AuthPage = lazy(() =>
  import('./pages/AccountPages').then((m) => ({ default: m.AuthPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/AccountPages').then((m) => ({ default: m.OrderTrackingPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/AccountPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.PrivacyPage }))
);
const ShippingReturnsPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.ShippingReturnsPage }))
);
const TermsPage = lazy(() =>
  import('./pages/PolicyPages').then((m) => ({ default: m.TermsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setHreflangLink(hreflang: string, href: string) {
  let el = document.querySelector<HTMLLinkElement>(`link[rel="alternate"][hreflang="${hreflang}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'alternate');
    el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

const KNOWN_STATIC_ROUTES = new Set([
  '/',
  '/shop',
  '/new-arrivals',
  '/our-story',
  '/craftsmanship',
  '/bespoke',
  '/contact',
  '/bag',
  '/checkout',
  '/wishlist',
  '/compare',
  '/account',
  '/auth',
  '/track-order',
  '/reset-password',
  '/admin',
  '/shipping-returns',
  '/privacy',
  '/terms',
]);

const NOINDEX_ROUTES = new Set([
  '/bag',
  '/checkout',
  '/account',
  '/auth',
  '/reset-password',
  '/admin',
]);

function RouteMetaAndScroll() {
  const location = useLocation();
  const params = useParams();
  const { getProductBySlugLive } = useStore();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });

    const path = location.pathname;
    const isAdminRoute = path === '/admin' || path.startsWith('/admin/');
    let isKnownRoute = KNOWN_STATIC_ROUTES.has(path) || isAdminRoute;
    let title = 'Maison Shamima — International Luxury Abaya Couture';
    let description =
      'Discover Maison Shamima: international luxury abaya couture, hand-embellished designs, crystal lace sets and bespoke abaya creations crafted with timeless elegance.';

    if (path === '/shop') {
      title = 'The Abaya Collection — Maison Shamima';
      description =
        'Explore the Maison Shamima luxury abaya catalogue — handbeaded abayas, crystal lace sets, collar coats and bridal abayas.';
    } else if (path === '/new-arrivals') {
      title = 'New Arrivals — Maison Shamima';
      description =
        'Recently unveiled luxury abaya creations handcrafted with pure silk, crystal lace and cascading beadwork.';
    } else if (path === '/our-story') {
      title = 'Our Story — Maison Shamima';
      description =
        'An expression of timeless elegance. Discover the creative vision and luxury abaya couture heritage of Maison Shamima.';
    } else if (path === '/craftsmanship') {
      title = 'Craftsmanship — Maison Shamima';
      description =
        'Inside the Maison Shamima atelier: pure silk textiles, hand-applied beadwork and precision abaya tailoring.';
    } else if (path === '/bespoke') {
      title = 'Bespoke Abaya Couture — Maison Shamima';
      description =
        'Commission a bespoke luxury abaya shaped around your custom measurements, preferred fabric shade and occasion.';
    } else if (path === '/contact') {
      title = 'Private Client & Contact — Maison Shamima';
      description =
        'Connect with the Maison Shamima Private Client concierge for individual abaya orders, bespoke commissions and boutique enquiries.';
    } else if (path === '/bag') {
      title = 'Your Bag — Maison Shamima';
      description = 'Review your selected Maison Shamima abaya creations and customisation details.';
    } else if (path === '/checkout') {
      title = 'Private Client Checkout — Maison Shamima';
      description = 'Complete your direct Maison Shamima abaya order with complimentary express global dispatch.';
    } else if (path === '/wishlist') {
      title = 'Saved Creations — Maison Shamima';
      description = 'Your curated selection of saved Maison Shamima luxury abayas.';
    } else if (path === '/compare') {
      title = 'Compare Abayas — Maison Shamima';
      description = 'Compare fabrics, detailing, pricing and customisation across Maison Shamima abaya creations.';
    } else if (path === '/account') {
      title = 'My Account — Maison Shamima';
    } else if (path === '/auth') {
      title = 'Client Sign In — Maison Shamima';
    } else if (path === '/track-order') {
      title = 'Track Order — Maison Shamima';
      description = 'Check live atelier preparation status and international courier dispatch details for your Maison Shamima order.';
    } else if (path === '/reset-password') {
      title = 'Reset Password — Maison Shamima';
    } else if (path === '/admin' || path.startsWith('/admin/')) {
      title = 'Atelier Administration — Maison Shamima';
    } else if (path === '/shipping-returns') {
      title = 'Shipping & Returns — Maison Shamima';
      description = 'International courier shipping, made-to-order timelines and client care guidance for Maison Shamima.';
    } else if (path === '/privacy') {
      title = 'Privacy Policy — Maison Shamima';
    } else if (path === '/terms') {
      title = 'Terms & Conditions — Maison Shamima';
    } else if (path.startsWith('/collections/')) {
      const slug = path.replace('/collections/', '');
      const col = getCollectionBySlug(slug);
      if (col) {
        isKnownRoute = true;
        title = `${col.name.en} — Maison Shamima`;
        description = col.intro.en;
      }
    } else if (path.startsWith('/product/')) {
      const slug = path.replace('/product/', '');
      const prod = getProductBySlugLive(slug);
      if (prod) {
        isKnownRoute = true;
        title = prod.seoTitle || `${prod.name} — Maison Shamima`;
        description = prod.seoDescription || prod.description;
      }
    }

    if (!isKnownRoute) {
      title = '404 · Page Not Found — Maison Shamima';
      description = 'The requested Maison Shamima abaya atelier page could not be found.';
    }

    const shouldNoIndex = !isKnownRoute || NOINDEX_ROUTES.has(path) || isAdminRoute;
    document.title = title;
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      shouldNoIndex ? 'noindex, nofollow' : 'index, follow'
    );
    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    if (typeof window !== 'undefined') {
      const canonicalHref = `${window.location.origin}${path}`;
      setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalHref);
      setCanonicalLink(canonicalHref);
      setHreflangLink('en', canonicalHref);
      setHreflangLink('ar', canonicalHref);
      setHreflangLink('x-default', canonicalHref);
    }
  }, [location.pathname, params, getProductBySlugLive]);

  return null;
}

function PageLoader() {
  const { t } = useLang();
  return (
    <div className="flex min-h-[55vh] items-center justify-center bg-[#F8F4EC] px-6 py-24">
      <p className="eyebrow text-[#594630]">{t('loading')}</p>
    </div>
  );
}

function LayoutShell() {
  const location = useLocation();
  const reduced = useReducedMotion();
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F4EC] text-[#14120F]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:border focus:border-[#C2A477] focus:bg-[#14120F] focus:px-4 focus:py-2 focus:text-xs focus:text-[#F8F4EC]"
      >
        Skip to content
      </a>
      <RouteMetaAndScroll />
      {!isAdminRoute && <Header />}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            >
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/new-arrivals" element={<NewArrivalsPage />} />
                <Route path="/collections/:slug" element={<CollectionPage />} />
                <Route path="/product/:slug" element={<ProductPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/our-story" element={<OurStoryPage />} />
                <Route path="/craftsmanship" element={<CraftsmanshipPage />} />
                <Route path="/bespoke" element={<BespokePage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/bag" element={<BagPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/track-order" element={<OrderTrackingPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/*" element={<AdminDashboardPage />} />
                <Route path="/shipping-returns" element={<ShippingReturnsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <WhatsAppFloatingButton />}
      {!isAdminRoute && <CookieConsentBar />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LanguageProvider>
          <StoreProvider>
            <BrowserRouter>
              <LayoutShell />
            </BrowserRouter>
          </StoreProvider>
        </LanguageProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
