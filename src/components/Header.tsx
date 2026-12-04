import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Globe,
  Heart,
  Layers,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  buildWhatsAppUrl,
  COLLECTIONS,
  COUTURE_CHAPTERS,
  CURRENCIES,
  formatUSD,
  INTERNATIONAL_REGIONS,
  type CurrencyCode,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { BrandWordmark, LuxuryImage } from './BrandWordmark';
import { luxButtonClass } from './Motion';

export function Header() {
  const { lang, setLang, t, pick } = useLang();
  const {
    lines,
    bagCount,
    setQty,
    removeFromBag,
    wishlist,
    compareSlugs,
    regionCode,
    setRegionCode,
    currencyCode,
    setCurrencyCode,
    formatPrice,
    trackEvent,
    isBagOpen,
    openBag,
    closeBag,
    isSearchOpen,
    openSearch,
    closeSearch,
    toast,
    whatsappConfig,
    addEnquiry,
    setExpressBuyLine,
    previewMemoryCache,
    catalogProducts,
    getProductBySlugLive,
    siteContent,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileMenuOpen(false);
    setMegaMenuOpen(false);
    setRegionMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen && !isBagOpen && !mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSearchOpen) closeSearch();
        if (isBagOpen) closeBag();
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, isBagOpen, mobileMenuOpen, closeSearch, closeBag]);

  const currentRegion =
    INTERNATIONAL_REGIONS.find((r) => r.code === regionCode) ?? INTERNATIONAL_REGIONS[0];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalogProducts.slice(0, 4);
    return catalogProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.colour.toLowerCase().includes(q) ||
        p.fabric.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.fabricSwatches.some((s) => s.name.toLowerCase().includes(q))
    );
  }, [searchQuery, catalogProducts]);

  const subtotal = useMemo(
    () =>
      lines.reduce((sum, item) => {
        const p = getProductBySlugLive(item.slug);
        return sum + (p?.price ?? 0) * item.qty;
      }, 0),
    [lines, getProductBySlugLive]
  );

  const bagWhatsAppUrl = useMemo(() => {
    if (!lines.length) return '';
    const msg = [
      'Hello Maison Shamima, I would like to order:',
      ...lines.map((line) => {
        const p = getProductBySlugLive(line.slug);
        if (!p) return '';
        const chosenColour = line.colour || p.colour;
        const chosenCode = line.colourCode || line.customisation?.colourCode || '';
        const customParts = [
          line.customisation?.garmentRegion
            ? `Layer: ${line.customisation.garmentRegion}`
            : '',
          line.customisation?.previewReference
            ? `Preview Ref: ${line.customisation.previewReference}`
            : '',
          line.customisation?.isCustomColourRequest
            ? 'Custom Colour Request (Requires Confirmation)'
            : '',
          line.customisation?.embellishment,
          line.customisation?.sleeve,
          line.customisation?.length,
          line.customisation?.notes,
        ]
          .filter(Boolean)
          .join(', ');
        return `• ${p.name} — Shade: ${chosenColour}${
          chosenCode ? ` (${chosenCode})` : ''
        }, Size: ${line.size} × ${line.qty} (${formatUSD(p.price * line.qty)})${
          customParts ? ` [${customParts}]` : ''
        }`;
      }),
      `Shipping destination: ${currentRegion.name.en}`,
      currencyCode !== 'USD'
        ? `Estimated subtotal (${currencyCode}): ${formatPrice(subtotal)} (${formatUSD(subtotal)} USD base)`
        : `Subtotal: ${formatUSD(subtotal)} (USD)`,
    ]
      .filter(Boolean)
      .join('\n');
    return buildWhatsAppUrl(msg, whatsappConfig.contactNumber);
  }, [lines, subtotal, currentRegion, currencyCode, formatPrice, whatsappConfig.contactNumber, getProductBySlugLive]);

  return (
    <>
      {/* Slim editorial announcement bar (hidden on small mobile to preserve viewport height) */}
      <div className="hidden sm:block bg-[#29211C] px-4 py-1.5 text-center text-[0.65rem] tracking-[0.22em] text-[#E8DCC8] uppercase rtl:tracking-normal rtl:text-xs">
        {pick(siteContent.announcementBar) || t('announce')}
      </div>

      <header
        className="sticky top-0 z-40 border-b border-[#E8DCC8] bg-[#F8F4EC]/95 backdrop-blur-md transition-colors"
        onMouseLeave={() => setMegaMenuOpen(false)}
      >
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-3.5 sm:px-6 md:px-8">
          {/* Zone 1: Navigation links (left) */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center text-[#14120F] lg:hidden cursor-pointer"
              aria-label={t('menu')}
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" strokeWidth={1.35} />
            </button>

            <nav className="hidden items-center gap-5 xl:gap-6 lg:flex" aria-label="Primary">
              <Link
                to="/"
                className={`eyebrow whitespace-nowrap shrink-0 transition-colors hover:text-[#14120F] ${
                  location.pathname === '/' ? 'text-[#14120F]' : 'text-[#594630]'
                }`}
              >
                {t('navHome')}
              </Link>
              <Link
                to="/shop"
                onMouseEnter={() => setMegaMenuOpen(true)}
                onFocus={() => setMegaMenuOpen(true)}
                className={`eyebrow whitespace-nowrap shrink-0 transition-colors hover:text-[#14120F] ${
                  location.pathname === '/shop' || location.pathname.startsWith('/collections/')
                    ? 'text-[#14120F]'
                    : 'text-[#594630]'
                }`}
              >
                {t('navShop')}
              </Link>
              <Link
                to="/bespoke"
                className={`eyebrow whitespace-nowrap shrink-0 transition-colors hover:text-[#14120F] ${
                  location.pathname === '/bespoke' ? 'text-[#14120F]' : 'text-[#594630]'
                }`}
              >
                {t('navBespoke')}
              </Link>
              <Link
                to="/our-story"
                className={`eyebrow whitespace-nowrap shrink-0 transition-colors hover:text-[#14120F] ${
                  location.pathname === '/our-story' ? 'text-[#14120F]' : 'text-[#594630]'
                }`}
              >
                {t('navStory')}
              </Link>
              <Link
                to="/contact"
                className={`eyebrow whitespace-nowrap shrink-0 transition-colors hover:text-[#14120F] ${
                  location.pathname === '/contact' ? 'text-[#14120F]' : 'text-[#594630]'
                }`}
              >
                {t('navContact')}
              </Link>
            </nav>
          </div>

          {/* Zone 2: Typographic Brand Wordmark (center) */}
          <Link
            to="/"
            className="group flex flex-col items-center text-center leading-none whitespace-nowrap shrink-0"
          >
            <BrandWordmark variant="compact" tone="dark" />
          </Link>

          {/* Zone 3: Utilities & Bag (right) */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label={t('search')}
              className="flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:text-[#C2A477] cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.35} />
            </button>

            {compareSlugs.length > 0 && (
              <Link
                to="/compare"
                aria-label={t('compareCreations')}
                className="relative hidden md:flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:text-[#C2A477]"
              >
                <Layers className="h-[17px] w-[17px]" strokeWidth={1.35} />
                <span className="absolute end-1 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#C2A477] px-1 text-[0.6rem] tabular-nums text-[#14120F]">
                  {compareSlugs.length}
                </span>
              </Link>
            )}

            <Link
              to="/wishlist"
              aria-label={t('wishlist')}
              className="relative hidden sm:flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:text-[#C2A477]"
            >
              <Heart className="h-[18px] w-[18px]" strokeWidth={1.35} />
              {wishlist.length > 0 && (
                <span className="absolute end-1.5 top-2 h-1.5 w-1.5 rounded-full bg-[#C2A477]" />
              )}
            </Link>

            <Link
              to="/account"
              aria-label={t('account')}
              className="hidden md:flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:text-[#C2A477]"
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.35} />
            </Link>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setRegionMenuOpen((v) => !v)}
                aria-label="Language and shipping destination"
                className="flex h-11 items-center gap-1.5 px-2 text-xs text-[#594630] transition-colors hover:text-[#14120F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-[#C2A477]" strokeWidth={1.5} />
                <span>{currentRegion.code}</span>
                <span aria-hidden="true">·</span>
                <span>{currencyCode}</span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'en' ? 'EN' : 'AR'}</span>
              </button>

              {regionMenuOpen && (
                <div className="absolute end-0 top-full mt-2 w-80 border border-[#E8DCC8] bg-[#F8F4EC] p-5 shadow-lg z-50">
                  <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-3">
                    <span className="eyebrow text-[#594630]">{t('preferredLanguage')}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setLang('en')}
                        className={`px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                          lang === 'en'
                            ? 'bg-[#14120F] text-[#F8F4EC]'
                            : 'text-[#594630] hover:text-[#14120F]'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('ar')}
                        className={`px-2.5 py-1 text-xs cursor-pointer transition-colors ${
                          lang === 'ar'
                            ? 'bg-[#14120F] text-[#F8F4EC]'
                            : 'text-[#594630] hover:text-[#14120F]'
                        }`}
                      >
                        العربية
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label
                      htmlFor="header-region-select"
                      className="eyebrow block text-[#594630]"
                    >
                      {t('regionLabel')}
                    </label>
                    <select
                      id="header-region-select"
                      value={regionCode}
                      onChange={(e) => setRegionCode(e.target.value)}
                      className="mt-2 w-full border border-[#E8DCC8] bg-[#F8F4EC] px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                    >
                      {INTERNATIONAL_REGIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {pick(r.name)}
                        </option>
                      ))}
                    </select>
                    <p className="mt-2 text-xs leading-relaxed text-[#594630]">
                      {pick(currentRegion.dispatchNote)}
                    </p>
                  </div>

                  <div className="mt-4 border-t border-[#E8DCC8] pt-3">
                    <label
                      htmlFor="header-currency-select"
                      className="eyebrow block text-[#594630]"
                    >
                      {t('currencyLabel')}
                    </label>
                    <select
                      id="header-currency-select"
                      value={currencyCode}
                      onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
                      className="mt-2 w-full border border-[#E8DCC8] bg-[#F8F4EC] px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} · {pick(c.name)}
                        </option>
                      ))}
                    </select>
                    <p className="mt-2 text-[0.7rem] leading-relaxed text-[#594630]">
                      {t('estimatedConversionNote')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="sm:hidden flex min-h-[44px] min-w-[44px] items-center justify-center px-2.5 text-xs text-[#594630] hover:text-[#14120F] cursor-pointer"
            >
              {t('langSwitch')}
            </button>

            <button
              type="button"
              onClick={openBag}
              aria-label={t('bag')}
              className="relative flex h-11 w-11 items-center justify-center text-[#14120F] transition-colors hover:text-[#C2A477] cursor-pointer"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.35} />
              {bagCount > 0 && (
                <span className="absolute end-1 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#14120F] px-1 text-[0.6rem] tabular-nums text-[#F8F4EC]">
                  {bagCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Luxury Desktop Mega Menu */}
        <AnimatePresence>
          {megaMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="hidden lg:block border-t border-[#E8DCC8] bg-[#F8F4EC] shadow-lg"
            >
              <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-8 py-10">
                <div className="col-span-4 border-e border-[#E8DCC8] pe-8">
                  <p className="eyebrow text-[#594630]">{t('explore')}</p>
                  <ul className="mt-5 space-y-3">
                    <li>
                      <Link
                        to="/shop"
                        className="font-display text-xl text-[#14120F] transition-colors hover:text-[#C2A477]"
                      >
                        {t('shopTitle')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/new-arrivals"
                        className="font-display text-xl text-[#14120F] transition-colors hover:text-[#C2A477]"
                      >
                        {t('newArrivals')}
                      </Link>
                    </li>
                    {COLLECTIONS.map((col) => (
                      <li key={col.slug}>
                        <Link
                          to={`/collections/${col.slug}`}
                          onClick={() =>
                            trackEvent('collection_click', {
                              source: 'header-mega',
                              target: `/collections/${col.slug}`,
                              collection: col.slug,
                            })
                          }
                          className="flex items-baseline justify-between font-display text-xl text-[#14120F] transition-colors hover:text-[#C2A477]"
                        >
                          <span>{pick(col.name)}</span>
                          <span
                            className="text-sm text-[#594630]"
                            style={{ fontFamily: 'var(--font-arabic)' }}
                          >
                            {col.arabicWord}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex gap-6 border-t border-[#E8DCC8] pt-4 text-xs text-[#594630]">
                    <Link to="/craftsmanship" className="hover:text-[#14120F]">
                      {t('navCraft')}
                    </Link>
                    <Link to="/compare" className="hover:text-[#14120F]">
                      {t('compareCreations')}
                    </Link>
                    <Link to="/contact" className="hover:text-[#14120F]">
                      {t('navContact')}
                    </Link>
                  </div>
                </div>

                <div className="col-span-8 grid grid-cols-3 gap-5">
                  {COUTURE_CHAPTERS.slice(0, 3).map((chap) => (
                    <Link key={chap.id} to={chap.to} className="group block">
                      <div className="aspect-[4/3] overflow-hidden bg-[#E8DCC8]/45">
                        <LuxuryImage
                          src={chap.image}
                          alt={pick(chap.title)}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-3 font-display text-lg text-[#14120F] group-hover:text-[#C2A477]">
                        {pick(chap.title)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#594630]">
                        {pick(chap.subtitle)}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Fullscreen Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#14120F] text-[#F8F4EC]"
          >
            <div className="flex items-center justify-between border-b border-[#F8F4EC]/10 px-5 py-4">
              <BrandWordmark variant="compact" tone="light" />
              <button
                type="button"
                aria-label={t('close')}
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 w-11 items-center justify-center text-[#F8F4EC] cursor-pointer"
              >
                <X className="h-6 w-6" strokeWidth={1.35} />
              </button>
            </div>

            <nav aria-label="Mobile menu" className="flex-1 space-y-8 px-6 py-8 text-center">
              <div>
                <p className="eyebrow mb-3 text-[0.62rem] text-[#C2A477]">
                  {t('navCollections')}
                </p>
                <div className="flex flex-col items-center gap-1">
                  {[
                    { to: '/shop', label: t('navShop') },
                    { to: '/new-arrivals', label: t('newArrivals') },
                    ...COLLECTIONS.map((c) => ({
                      to: `/collections/${c.slug}`,
                      label: pick(c.name),
                    })),
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center justify-center font-display text-2xl text-[#F8F4EC] transition-colors hover:text-[#C2A477]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#F8F4EC]/10 pt-6">
                <p className="eyebrow mb-3 text-[0.62rem] text-[#C2A477]">
                  {t('footerMaison')}
                </p>
                <div className="flex flex-col items-center gap-1">
                  {[
                    { to: '/bespoke', label: t('navBespoke') },
                    { to: '/craftsmanship', label: t('navCraft') },
                    { to: '/our-story', label: t('navStory') },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center justify-center font-display text-xl text-[#F8F4EC] transition-colors hover:text-[#C2A477]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#F8F4EC]/10 pt-6">
                <p className="eyebrow mb-3 text-[0.62rem] text-[#C2A477]">
                  {t('footerClient')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  {[
                    { to: '/track-order', label: t('trackOrder') },
                    { to: '/wishlist', label: t('wishlist') },
                    { to: '/compare', label: t('compareCreations') },
                    { to: '/account', label: t('account') },
                    { to: '/contact', label: t('navContact') },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center justify-center px-2 text-sm text-[#E8DCC8] transition-colors hover:text-[#C2A477]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </nav>

            <div className="border-t border-[#F8F4EC]/10 px-6 py-5 text-center">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
                  className="eyebrow min-h-[44px] px-3 text-[#C2A477] cursor-pointer"
                >
                  {t('langSwitch')}
                </button>
                <span className="text-[#C2A477]/60">·</span>
                <select
                  aria-label={t('regionLabel')}
                  value={regionCode}
                  onChange={(e) => setRegionCode(e.target.value)}
                  className="min-h-[44px] bg-transparent text-xs text-[#E8DCC8] outline-none"
                >
                  {INTERNATIONAL_REGIONS.map((r) => (
                    <option key={r.code} value={r.code} className="bg-[#14120F]">
                      {pick(r.name)}
                    </option>
                  ))}
                </select>
                <span className="text-[#C2A477]/60">·</span>
                <select
                  aria-label={t('currencyLabel')}
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
                  className="min-h-[44px] bg-transparent text-xs text-[#C2A477] outline-none"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-[#14120F]">
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-down Search Drawer */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-[#14120F]/55 backdrop-blur-xs"
            onClick={closeSearch}
          >
            <motion.div
              initial={{ y: -24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -24, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="border-b border-[#E8DCC8] bg-[#F8F4EC] px-6 py-8 md:px-10"
            >
              <div className="mx-auto max-w-5xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = searchQuery.trim();
                    closeSearch();
                    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
                  }}
                  className="flex items-center gap-4 border-b border-[#14120F] pb-3"
                >
                  <Search className="h-5 w-5 shrink-0 text-[#594630]" strokeWidth={1.35} />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('searchPrompt')}
                    aria-label={t('search')}
                    className="w-full bg-transparent font-display text-2xl text-[#14120F] outline-none placeholder:text-[#594630]"
                  />
                  <button
                    type="button"
                    onClick={closeSearch}
                    aria-label={t('close')}
                    className="flex h-11 w-11 shrink-0 items-center justify-center text-[#14120F] hover:text-[#C2A477] cursor-pointer"
                  >
                    <X className="h-5 w-5" strokeWidth={1.35} />
                  </button>
                </form>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="eyebrow text-[#594630]">
                    {searchQuery.trim() ? `${searchResults.length} ${t('pieces')}` : t('searchSuggestions')}
                  </p>
                  {searchQuery.trim() && searchResults.length > 0 && (
                    <Link
                      to={`/shop?q=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={closeSearch}
                      className="eyebrow text-[0.65rem] text-[#14120F] underline underline-offset-4 hover:text-[#594630]"
                    >
                      {t('viewAllResults')} ({searchResults.length}) →
                    </Link>
                  )}
                </div>

                {searchResults.length === 0 ? (
                  <p className="mt-6 text-sm text-[#594630]">{t('noResults')}</p>
                ) : (
                  <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
                    {searchResults.slice(0, 4).map((item) => (
                      <Link
                        key={item.slug}
                        to={`/product/${item.slug}`}
                        onClick={closeSearch}
                        className="group block"
                      >
                        <div className="aspect-[3/4] overflow-hidden bg-[#E8DCC8]/40">
                          <LuxuryImage
                            src={item.images[0]}
                            alt={item.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-3 font-display text-lg text-[#14120F]" dir="ltr">
                          {item.name}
                        </p>
                        <p className="mt-1 tabular-nums text-xs text-[#594630]">
                          {formatPrice(item.price)}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-over Shopping Bag Drawer */}
      <AnimatePresence>
        {isBagOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#14120F]/55 backdrop-blur-xs"
            onClick={closeBag}
          >
            <motion.aside
              initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              aria-label={t('bagTitle')}
              className="flex h-full w-full max-w-md flex-col bg-[#F8F4EC] text-[#14120F] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E8DCC8] px-6 py-5">
                <div>
                  <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
                  <h2 className="mt-1 font-display text-2xl">{t('bagTitle')}</h2>
                </div>
                <button
                  type="button"
                  onClick={closeBag}
                  aria-label={t('close')}
                  className="flex h-11 w-11 items-center justify-center text-[#14120F] hover:text-[#C2A477] cursor-pointer"
                >
                  <X className="h-5 w-5" strokeWidth={1.35} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6">
                {lines.length === 0 ? (
                  <div className="py-16 text-center">
                    <BrandWordmark variant="crest" tone="dark" />
                    <p className="mt-6 text-sm text-[#594630]">{t('bagEmpty')}</p>
                    <Link
                      to="/shop"
                      onClick={closeBag}
                      className={luxButtonClass('outline', 'mt-8')}
                    >
                      {t('ctaDiscover')}
                    </Link>
                  </div>
                ) : (
                  <ul className="divide-y divide-[#E8DCC8]">
                    {lines.map((line) => {
                      const product = getProductBySlugLive(line.slug);
                      if (!product) return null;
                      const chosenColour = line.colour || product.colour;
                      const chosenCode =
                        line.colourCode || line.customisation?.colourCode || '';
                      const matchedPreview = line.customisation?.previewReference
                        ? Object.values(previewMemoryCache).find(
                            (p) => p.reference === line.customisation?.previewReference
                          )
                        : undefined;
                      const thumbSrc =
                        matchedPreview?.previewDataUrl || product.images[0];
                      return (
                        <li
                          key={`${line.slug}-${line.size}-${chosenColour}`}
                          className="flex gap-4 py-5"
                        >
                          <Link
                            to={`/product/${product.slug}`}
                            onClick={closeBag}
                            className="h-28 w-20 shrink-0 overflow-hidden bg-[#E8DCC8]/40"
                          >
                            <LuxuryImage
                              src={thumbSrc}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  to={`/product/${product.slug}`}
                                  onClick={closeBag}
                                  className="font-display text-lg leading-snug text-[#14120F]"
                                  dir="ltr"
                                >
                                  {product.name}
                                </Link>
                                <span className="shrink-0 tabular-nums text-sm text-[#14120F]">
                                  {formatPrice(product.price * line.qty)}
                                </span>
                              </div>
                              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#594630]">
                                <span>
                                  {t('size')}: {line.size} · {chosenColour}
                                  {chosenCode ? ` (${chosenCode})` : ''}
                                </span>
                              </p>
                              {(line.customisation?.isAiPreview ||
                                line.customisation?.requiresConfirmation) && (
                                <p className="mt-1.5 border border-[#C2A477]/50 bg-[#E8DCC8]/35 px-2 py-1 text-[0.62rem] text-[#14120F]">
                                  {line.customisation.previewReference
                                    ? `${line.customisation.previewReference} · `
                                    : ''}
                                  {t('colourConfirmationRequired')}
                                </p>
                              )}
                              {line.customisation &&
                                (line.customisation.embellishment ||
                                  line.customisation.length ||
                                  line.customisation.garmentRegion) && (
                                  <p className="mt-1 text-[0.7rem] text-[#594630]">
                                    {[
                                      line.customisation.garmentRegion,
                                      line.customisation.embellishment,
                                      line.customisation.length,
                                    ]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </p>
                                )}
                            </div>
                            <div className="mt-3 flex items-center justify-between">
                              <div className="flex items-center border border-[#E8DCC8]">
                                <button
                                  type="button"
                                  aria-label={t('decreaseQuantity')}
                                  onClick={() =>
                                    setQty(line.slug, line.size, line.qty - 1, line.colour)
                                  }
                                  className="flex h-11 w-11 items-center justify-center text-[#14120F] hover:bg-[#E8DCC8]/45 cursor-pointer"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-8 text-center tabular-nums text-xs">
                                  {line.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={t('increaseQuantity')}
                                  onClick={() =>
                                    setQty(line.slug, line.size, line.qty + 1, line.colour)
                                  }
                                  className="flex h-11 w-11 items-center justify-center text-[#14120F] hover:bg-[#E8DCC8]/45 cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  removeFromBag(line.slug, line.size, line.colour)
                                }
                                className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                              >
                                {t('remove')}
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {lines.length > 0 && (
                <div className="border-t border-[#E8DCC8] bg-[#E8DCC8]/35 p-6">
                  <div className="flex items-baseline justify-between">
                    <span className="eyebrow text-[#594630]">{t('subtotal')}</span>
                    <span className="tabular-nums font-display text-2xl text-[#14120F]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                  {currencyCode !== 'USD' && (
                    <p className="mt-1 text-[0.7rem] text-[#594630]">
                      {formatUSD(subtotal)} USD base · {t('estimatedConversionNote')}
                    </p>
                  )}
                  <p className="mt-2 text-xs leading-relaxed text-[#594630]">
                    {t('shippingNote')}
                  </p>
                  <div className="mt-5 grid gap-2.5">
                    <Link
                      to="/checkout"
                      onClick={() => {
                        setExpressBuyLine(null);
                        closeBag();
                      }}
                      className={luxButtonClass('dark', 'w-full')}
                    >
                      {t('proceedToCheckout')}
                    </Link>
                    <Link
                      to="/bag"
                      onClick={closeBag}
                      className={luxButtonClass('outline', 'w-full')}
                    >
                      {t('viewBag')}
                    </Link>
                    {bagWhatsAppUrl && (
                      <a
                        href={bagWhatsAppUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => {
                          addEnquiry('order', {
                            region: currentRegion.name.en,
                            subtotal: formatUSD(subtotal),
                            items: lines
                              .map((line) => {
                                const code =
                                  line.colourCode ||
                                  line.customisation?.colourCode ||
                                  '';
                                const ref =
                                  line.customisation?.previewReference || '';
                                return `${line.slug} (${line.colour || 'signature'}${
                                  code ? ` ${code}` : ''
                                }, ${line.size} x${line.qty}${
                                  ref ? `, ${ref}` : ''
                                })`;
                              })
                              .join('; '),
                          });
                          closeBag();
                        }}
                        className="mt-1 block text-center text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F]"
                      >
                        {t('askConcierge')}
                      </a>
                    )}
                  </div>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Restrained luxury toast feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.25 }}
            role="status"
            className="fixed bottom-20 end-4 sm:bottom-20 sm:end-6 z-50 border border-[#C2A477]/55 bg-[#14120F] px-5 py-3.5 text-[#F8F4EC] shadow-xl"
          >
            <p className="text-xs tracking-wide">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-[0.7rem] text-[#E8DCC8]">{toast.description}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
