import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  Heart,
  Layers,
  Maximize2,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  Ruler,
  Share2,
  ShieldCheck,
  Sparkles,
  Truck,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  ABAYA_SIZES,
  buildWhatsAppUrl,
  COLOUR_FAMILIES,
  formatUSD,
  getCollectionBySlug,
  INTERNATIONAL_REGIONS,
  type ColourFamily,
  type FabricSwatchOption,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { BrandWordmark, LuxuryImage } from '../components/BrandWordmark';
import { luxButtonClass, SectionHeading } from '../components/Motion';
import { ProductCard } from '../components/ProductCard';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { VideoModal } from '../components/VideoModal';
import type { ShowcaseVideoItem } from '../data/videoLibrary';

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { t, pick } = useLang();
  const reduced = useReducedMotion();
  const {
    addToBag,
    openBag,
    setExpressBuyLine,
    isWishlisted,
    toggleWishlist,
    isCompared,
    toggleCompare,
    recordViewed,
    recentlyViewed,
    regionCode,
    currencyCode,
    formatPrice,
    trackEvent,
    setActiveProductContext,
    whatsappConfig,
    addEnquiry,
    showToast,
    recolourConfig,
    catalogProducts,
    getProductBySlugLive,
  } = useStore();

  const product = slug ? getProductBySlugLive(slug) : undefined;
  const currentRegion =
    INTERNATIONAL_REGIONS.find((r) => r.code === regionCode) ?? INTERNATIONAL_REGIONS[0];

  const [activeImage, setActiveImage] = useState(0);
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedColourCode, setSelectedColourCode] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [sizeError, setSizeError] = useState(false);
  const [qty, setQty] = useState(1);
  const [activeShadeFamily, setActiveShadeFamily] = useState<'ALL' | ColourFamily>('ALL');
  const [showAllShades, setShowAllShades] = useState(false);
  const [showCustomisationPanel, setShowCustomisationPanel] = useState(false);
  const sizeSectionRef = useRef<HTMLDivElement>(null);
  const modalPreviousFocusRef = useRef<HTMLElement | null>(null);

  // Bespoke Shade Request States (honest atelier dye options without simulated image filters)
  const [showCustomColourBox, setShowCustomColourBox] = useState(false);
  const [customColourName, setCustomColourName] = useState('');
  const [customColourHex, setCustomColourHex] = useState('#184A38');
  const [isCustomColourActive, setIsCustomColourActive] = useState(false);

  const [embellishmentPref, setEmbellishmentPref] = useState('');
  const [sleevePref, setSleevePref] = useState('');
  const [lengthPref, setLengthPref] = useState('');
  const [customNotes, setCustomNotes] = useState('');

  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showBespokeModal, setShowBespokeModal] = useState(false);
  const [bespokeName, setBespokeName] = useState('');
  const [bespokeEmail, setBespokeEmail] = useState('');
  const [bespokePhone, setBespokePhone] = useState('');
  const [bespokeMessage, setBespokeMessage] = useState('');
  const [bespokeRef, setBespokeRef] = useState<string | null>(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const primaryCtaRef = useRef<HTMLDivElement>(null);

  // PDP Vertical Reel controls & IntersectionObserver autoplay
  const reelWrapRef = useRef<HTMLDivElement>(null);
  const reelVideoRef = useRef<HTMLVideoElement>(null);
  const [reelInView, setReelInView] = useState(false);
  const [reelPlaying, setReelPlaying] = useState(false);
  const [reelMuted, setReelMuted] = useState(true);
  const [reelUserPaused, setReelUserPaused] = useState(false);
  const [reelProgress, setReelProgress] = useState(0);
  const [reelFullscreen, setReelFullscreen] = useState<ShowcaseVideoItem | null>(null);
  const reelViewedSlugRef = useRef<string | null>(null);
  const reelCompleteSlugRef = useRef<string | null>(null);

  useEffect(() => {
    const el = reelWrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setReelInView(entry.isIntersecting && entry.intersectionRatio >= 0.6);
      },
      { threshold: [0, 0.35, 0.6, 0.85] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.slug, product?.videoUrl]);

  useEffect(() => {
    setReelProgress(0);
    setReelPlaying(false);
    setReelUserPaused(false);
    reelViewedSlugRef.current = null;
    reelCompleteSlugRef.current = null;
  }, [product?.slug]);

  useEffect(() => {
    const v = reelVideoRef.current;
    if (!v) return;
    if (reelFullscreen || !reelInView) {
      if (!v.paused) v.pause();
      return;
    }
    if (!reduced && !reelUserPaused) {
      v.muted = reelMuted;
      v.play().catch(() => {
        setReelPlaying(false);
      });
    }
  }, [reelInView, reelFullscreen, reduced, reelUserPaused, reelMuted]);

  useEffect(() => {
    setActiveImage(0);
    setSelectedColour(product?.colour ?? '');
    const initialSwatch = product?.fabricSwatches[0];
    setSelectedColourCode(initialSwatch?.hex ?? '#E8DCC8');
    setSelectedSize('');
    setSizeError(false);
    setQty(1);
    setActiveShadeFamily('ALL');
    setShowCustomisationPanel(false);
    setShowCustomColourBox(false);
    setCustomColourName('');
    setIsCustomColourActive(false);
    setEmbellishmentPref(product?.customisation.embellishmentOptions[0] ?? '');
    setSleevePref(product?.customisation.sleeveOptions[0] ?? '');
    setLengthPref(product?.customisation.lengthOptions[0] ?? '');
    setCustomNotes('');
    setShowSizeGuide(false);
    setShowBespokeModal(false);
    setBespokeRef(null);
    setLightboxOpen(false);
    setZoomed(false);

    if (product) {
      recordViewed(product.slug);
    }
  }, [slug, product?.slug, product?.colour, recordViewed]);

  const swatches = useMemo(() => {
    if (!product) return [];
    const globalEnabled = new Set(recolourConfig.enabledColourNames);
    const productRule = recolourConfig.productAllowedColours[product.slug];
    const hasProductRule = Array.isArray(productRule) && productRule.length > 0;
    const productSet = hasProductRule ? new Set(productRule) : null;

    return product.fabricSwatches.filter((s) => {
      if (s.availability === 'photographed') return true;
      if (recolourConfig.enabledColourNames.length > 0 && !globalEnabled.has(s.name)) {
        return false;
      }
      if (productSet && !productSet.has(s.name)) {
        return false;
      }
      return true;
    });
  }, [product, recolourConfig.enabledColourNames, recolourConfig.productAllowedColours]);

  const activeColour = selectedColour || product?.colour || '';
  const activeSwatch: FabricSwatchOption | undefined =
    swatches.find((s) => s.name === activeColour) ?? swatches[0];
  const activeHex = (
    selectedColourCode ||
    activeSwatch?.hex ||
    '#E8DCC8'
  ).toUpperCase();

  useEffect(() => {
    if (!product) {
      setActiveProductContext(null);
      return;
    }
    setActiveProductContext({
      slug: product.slug,
      name: product.name,
      colour: activeColour,
      colourCode: activeHex,
      size: selectedSize,
      isCustomColourRequest:
        isCustomColourActive || activeSwatch?.availability === 'made-to-order',
    });
    return () => setActiveProductContext(null);
  }, [
    product,
    activeColour,
    activeHex,
    selectedSize,
    isCustomColourActive,
    activeSwatch?.availability,
    setActiveProductContext,
  ]);

  useEffect(() => {
    const target = primaryCtaRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [product?.slug]);

  useEffect(() => {
    setShowAllShades(false);
  }, [product?.slug, activeShadeFamily]);

  useEffect(() => {
    if (!showBespokeModal && !lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
          setZoomed(false);
        }
        if (showBespokeModal) {
          setShowBespokeModal(false);
        }
        modalPreviousFocusRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBespokeModal, lightboxOpen]);

  if (!product) {
    return (
      <section className="mx-auto max-w-2xl px-6 py-28 text-center">
        <p className="eyebrow text-[#594630]">MAISON SHAMIMA</p>
        <h1 className="mt-4 font-display text-4xl text-[#14120F]">
          Creation Not Found
        </h1>
        <Link to="/shop" className={luxButtonClass('outline', 'mt-8')}>
          {t('ctaDiscover')}
        </Link>
      </section>
    );
  }

  const collection = getCollectionBySlug(product.category);
  const related = catalogProducts
    .filter((p) => p.category === product.category && p.slug !== product.slug)
    .slice(0, 4);
  const recentProducts = recentlyViewed
    .filter((s) => s !== product.slug)
    .map((s) => getProductBySlugLive(s))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);
  const isOutOfStock =
    product.status === 'out_of_stock' ||
    (typeof product.stockQty === 'number' && product.stockQty <= 0);
  const regularUsd = product.regularPrice ?? product.price;
  const hasSale =
    typeof product.salePrice === 'number' &&
    product.salePrice > 0 &&
    product.salePrice < regularUsd;

  const saved = isWishlisted(product.slug);
  const compared = isCompared(product.slug);
  const visibleChartSwatches =
    activeShadeFamily === 'ALL'
      ? swatches
      : swatches.filter((s) => s.family === activeShadeFamily);
  const displayedChartSwatches =
    activeShadeFamily === 'ALL' && !showAllShades && visibleChartSwatches.length > 9
      ? visibleChartSwatches.slice(0, 9)
      : visibleChartSwatches;
  const availableSizes = (() => {
    const sizeList = product.sizes;
    if (!sizeList?.length) return ABAYA_SIZES;
    const matched = ABAYA_SIZES.filter((s) => sizeList.includes(s.code));
    return matched.length > 0 ? matched : ABAYA_SIZES;
  })();
  const selectedSizeSpec = availableSizes.find((s) => s.code === selectedSize);

  const productPageUrl =
    typeof window !== 'undefined' ? window.location.href : '';

  const customSummaryParts = [
    activeColour ? `Shade: ${activeColour} (${activeHex})` : '',
    selectedSize ? `Size: ${selectedSize}` : '',
    isCustomColourActive
      ? 'Custom Colour Request (Requires Atelier Confirmation)'
      : activeSwatch?.availability === 'made-to-order'
        ? 'Made-to-Order Shade Request (Requires Dye Confirmation)'
        : '',
    embellishmentPref &&
    embellishmentPref !== product.customisation.embellishmentOptions[0]
      ? `Embellishment: ${embellishmentPref}`
      : '',
    sleevePref && sleevePref !== product.customisation.sleeveOptions[0]
      ? `Sleeve: ${sleevePref}`
      : '',
    lengthPref && lengthPref !== product.customisation.lengthOptions[0]
      ? `Length: ${lengthPref}`
      : '',
    customNotes.trim() ? `Notes: ${customNotes.trim()}` : '',
  ].filter(Boolean);

  const whatsAppHref = buildWhatsAppUrl(
    [
      `Hello Maison Shamima Private Client Team, I would like to enquire about: ${product.name}`,
      customSummaryParts.length > 0
        ? `Selected Preferences — ${customSummaryParts.join(' · ')}`
        : '',
      `Shipping Destination: ${currentRegion.name.en}`,
      productPageUrl ? `Link: ${productPageUrl}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    whatsappConfig.contactNumber
  );

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images,
    description: product.description,
    brand: { '@type': 'Brand', name: 'Maison Shamima' },
    color: activeColour,
    material: product.fabric,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: product.price,
      availability:
        product.availability === 'Ready for Atelier Dispatch'
          ? 'https://schema.org/InStock'
          : 'https://schema.org/PreOrder',
    },
  };

  const handleSelectSwatch = (swatch: FabricSwatchOption) => {
    setIsCustomColourActive(false);
    setSelectedColour(swatch.name);
    setSelectedColourCode(swatch.hex);
    if (swatch.matchingImageIndexes.length > 0) {
      setActiveImage(swatch.matchingImageIndexes[0]);
    }
  };

  const handleRequestCustomShade = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName =
      customColourName.trim() || `Custom Shade (${customColourHex.toUpperCase()})`;
    const cleanedHex = customColourHex.toUpperCase();
    setIsCustomColourActive(true);
    setSelectedColour(cleanedName);
    setSelectedColourCode(cleanedHex);
    setShowCustomColourBox(false);
    showToast('Bespoke shade selected', `${cleanedName} (${cleanedHex}) will be confirmed by our atelier.`);
  };

  const buildSelectedLine = () => {
    const requiresConfirmation = Boolean(
      isCustomColourActive || activeSwatch?.availability === 'made-to-order'
    );
    return {
      slug: product.slug,
      size: selectedSize,
      qty,
      colour: activeColour,
      colourCode: activeHex,
      customisation: {
        colour: activeColour,
        colourCode: activeHex,
        embellishment: embellishmentPref || undefined,
        sleeve: sleevePref || undefined,
        length: lengthPref || undefined,
        notes: customNotes.trim() || undefined,
        isCustomColourRequest: isCustomColourActive || undefined,
        requiresConfirmation,
      },
    };
  };

  const handleAdd = () => {
    if (isOutOfStock) {
      showToast('Currently Out of Stock', product.name);
      return;
    }
    if (!selectedSize) {
      setSizeError(true);
      showToast(t('selectSize'));
      sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSizeError(false);
    const outcome = addToBag(buildSelectedLine());
    if (outcome === 'blocked') return;
    if (outcome === 'added') {
      showToast(t('added'), `${product.name} · ${activeColour} · ${selectedSize}`);
    }
    openBag();
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      showToast('Currently Out of Stock', product.name);
      return;
    }
    if (!selectedSize) {
      setSizeError(true);
      showToast(t('selectSize'));
      sizeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setSizeError(false);
    setExpressBuyLine(buildSelectedLine());
    navigate('/checkout?mode=express');
  };

  const handleToggleWishlist = () => {
    toggleWishlist(product.slug);
    showToast(saved ? t('unsaveCreation') : t('saveCreation'), product.name);
  };

  const handleToggleCompare = () => {
    toggleCompare(product.slug);
    showToast(
      compared ? t('removedFromCompare') : t('addedToCompare'),
      product.name
    );
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.name} — Maison Shamima`,
          text: product.description,
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      showToast(t('linkCopied'), product.name);
    } catch {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast(t('linkCopied'), product.name);
      } catch {
        // User cancelled or clipboard unavailable
      }
    }
  };

  const handleOpenBespokeModal = () => {
    modalPreviousFocusRef.current = document.activeElement as HTMLElement | null;
    setBespokeRef(null);
    setBespokeMessage(
      `Requesting bespoke tailoring for ${product.name} in ${activeColour} (${activeHex})${
        selectedSize ? ` · Size ${selectedSize}` : ''
      }. Embellishment: ${
        embellishmentPref || 'Atelier default'
      }. Sleeve: ${sleevePref || 'Atelier default'}. Length: ${
        lengthPref || 'Standard Atelier Length'
      }.${customNotes.trim() ? ` Additional notes: ${customNotes.trim()}` : ''}`
    );
    setShowBespokeModal(true);
  };

  const handleSubmitBespokeModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bespokeName.trim() || !bespokeEmail.trim() || !bespokeMessage.trim()) {
      showToast('Please complete your name, email and bespoke vision.');
      return;
    }
    if (!EMAIL_REGEX.test(bespokeEmail.trim())) {
      showToast(t('invalidEmail'));
      return;
    }
    const record = addEnquiry('bespoke', {
      name: bespokeName.trim(),
      email: bespokeEmail.trim(),
      phone: bespokePhone.trim() || 'Not provided',
      garment: product.name,
      preferredShade: `${activeColour} (${activeHex})`,
      preferredSize: selectedSize || 'Custom / Bespoke',
      embellishment: embellishmentPref || 'Original',
      sleeve: sleevePref || 'Original',
      length: lengthPref || 'Standard',
      region: currentRegion.name.en,
      message: bespokeMessage.trim(),
    });
    setBespokeRef(record.reference);
  };

  const prevImage = () => {
    setActiveImage((i) => (i - 1 + product.images.length) % product.images.length);
  };
  const nextImage = () => {
    setActiveImage((i) => (i + 1) % product.images.length);
  };

  const displayedMainUrl = product.images[activeImage];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, '\\u003c'),
        }}
      />

      {/* Breadcrumb */}
      <div className="mx-auto max-w-7xl px-6 pt-8 md:px-8">
        <nav
          aria-label="Breadcrumb"
          className="eyebrow flex flex-wrap items-center gap-2 text-[0.62rem] text-[#594630]"
        >
          <Link to="/" className="hover:text-[#14120F]">
            {t('home')}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop" className="hover:text-[#14120F]">
            {t('navShop')}
          </Link>
          {collection && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/collections/${collection.slug}`} className="hover:text-[#14120F]">
                {pick(collection.name)}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="text-[#14120F]" dir="ltr">
            {product.name}
          </span>
        </nav>
      </div>

      {/* Main PDP Split Layout */}
      <section className="mx-auto grid max-w-7xl items-start gap-12 px-6 py-10 md:px-8 lg:grid-cols-12 lg:py-16">
        {/* Left: Sticky Editorial Gallery */}
        <div className="flex flex-col-reverse gap-4 md:flex-row lg:sticky lg:top-24 lg:col-span-7">
          <div className="flex gap-3 overflow-x-auto md:w-20 md:flex-col md:overflow-visible">
            {product.images.map((img, idx) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImage(idx)}
                aria-label={`${t('viewImage')} ${idx + 1}`}
                className={`relative w-16 shrink-0 overflow-hidden border transition-all duration-300 md:w-full cursor-pointer ${
                  idx === activeImage
                    ? 'border-[#C2A477] opacity-100 ring-1 ring-[#C2A477]/60'
                    : 'border-transparent opacity-60 hover:opacity-100'
                }`}
              >
                <LuxuryImage
                  src={img}
                  alt={`${product.name} thumbnail ${idx + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4">
            <div className="relative aspect-[3/4] w-full overflow-hidden border border-[#D4D0C8]/75 bg-[#E8DCC8]/35">
              {product.images.map((img, idx) => (
                <LuxuryImage
                  key={img}
                  src={img}
                  alt={`${product.name} — view ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                    idx === activeImage ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}

              {/* Active Shade Tag Overlay */}
              <div className="pointer-events-none absolute start-4 top-4 flex flex-wrap items-center gap-2 border border-[#E8DCC8]/80 bg-[#F8F4EC]/95 px-3 py-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-[#14120F]/20"
                  style={{
                    background: activeSwatch?.gradient || activeHex,
                  }}
                />
                <span className="eyebrow text-[0.58rem] text-[#14120F]">
                  {activeColour} · {activeHex}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  modalPreviousFocusRef.current = document.activeElement as HTMLElement | null;
                  setLightboxOpen(true);
                }}
                aria-label={t('zoomImage')}
                className="absolute bottom-4 end-4 z-10 flex h-10 w-10 items-center justify-center bg-[#F8F4EC]/95 text-[#14120F] transition-colors hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
              >
                <Expand className="h-4 w-4" strokeWidth={1.35} />
              </button>
            </div>

            {product.videoUrl && (
              <div ref={reelWrapRef} className="border border-[#E8DCC8] bg-[#14120F] p-4">
                <p className="eyebrow mb-3 text-center text-[0.58rem] text-[#C2A477]">
                  {t('atelierFilmLabel')}
                </p>
                <div className="relative mx-auto max-w-[320px] overflow-hidden border border-[#C2A477]/35 bg-[#0D0B09]">
                  <video
                    ref={reelVideoRef}
                    key={product.videoUrl}
                    src={product.videoUrl}
                    poster={product.videoPoster}
                    playsInline
                    loop
                    muted={reelMuted}
                    preload="metadata"
                    aria-label={`${product.name} ${t('atelierFilmLabel')}`}
                    onClick={() => {
                      const v = reelVideoRef.current;
                      if (!v) return;
                      if (v.paused) {
                        setReelUserPaused(false);
                        v.play().catch(() => {});
                      } else {
                        setReelUserPaused(true);
                        v.pause();
                      }
                    }}
                    onPlay={() => {
                      setReelPlaying(true);
                      if (reelViewedSlugRef.current !== product.slug) {
                        reelViewedSlugRef.current = product.slug;
                        trackEvent('video_view', {
                          source: 'pdp-reel',
                          slug: product.slug,
                          title: product.name,
                        });
                      }
                    }}
                    onPause={() => setReelPlaying(false)}
                    onTimeUpdate={(e) => {
                      const v = e.currentTarget;
                      if (v.duration > 0) {
                        const pct = Math.min(100, (v.currentTime / v.duration) * 100);
                        setReelProgress(pct);
                        if (pct >= 85 && reelCompleteSlugRef.current !== product.slug) {
                          reelCompleteSlugRef.current = product.slug;
                          trackEvent('video_complete', {
                            source: 'pdp-reel',
                            slug: product.slug,
                            title: product.name,
                          });
                        }
                      }
                    }}
                    className="aspect-[9/16] w-full cursor-pointer object-cover"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#14120F]/50"
                  >
                    <div
                      className="h-full bg-[#C2A477] transition-[width] duration-150 ease-linear"
                      style={{ width: `${reelProgress}%` }}
                    />
                  </div>

                  <div className="absolute end-2.5 top-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const v = reelVideoRef.current;
                        if (!v) return;
                        if (v.paused) {
                          setReelUserPaused(false);
                          v.play().catch(() => {});
                        } else {
                          setReelUserPaused(true);
                          v.pause();
                        }
                      }}
                      aria-label={reelPlaying ? t('pauseVideo') : t('playVideo')}
                      className="flex h-10 w-10 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      {reelPlaying ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const nextMuted = !reelMuted;
                        setReelMuted(nextMuted);
                        const v = reelVideoRef.current;
                        if (v) {
                          v.muted = nextMuted;
                          if (!nextMuted && v.paused) {
                            setReelUserPaused(false);
                            v.play().catch(() => {});
                          }
                        }
                      }}
                      aria-label={reelMuted ? t('unmuteAudio') : t('muteAudio')}
                      className="flex h-10 w-10 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      {reelMuted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const v = reelVideoRef.current;
                        if (v && !v.paused) v.pause();
                        setReelFullscreen({
                          id: `pdp-${product.slug}`,
                          number: '01',
                          category: 'signature-abaya',
                          title: { en: product.name, ar: product.name },
                          subtitle: { en: product.colour, ar: product.colour },
                          description: { en: product.highlight, ar: product.highlight },
                          captionText: product.fabric,
                          videoUrl: product.videoUrl || '',
                          posterUrl: product.videoPoster || product.images[0],
                          duration: '0:12',
                          displayOrder: 1,
                          enabled: true,
                          isPlaceholder: false,
                          collectionLink: `/collections/${product.category}`,
                          collectionLabel: {
                            en: t('ctaDiscover'),
                            ar: t('ctaDiscover'),
                          },
                        });
                      }}
                      aria-label={t('fullscreenFilm')}
                      className="flex h-10 w-10 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Ordered Product Purchase & AI Shade Studio */}
        <div className="lg:col-span-5">
          {/* 1. Product Name & Availability */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {collection && (
              <p className="eyebrow text-[#594630]">{pick(collection.name)}</p>
            )}
            <span className="eyebrow border border-[#C2A477]/55 bg-[#E8DCC8]/40 px-2.5 py-1 text-[0.56rem] text-[#14120F]">
              {isOutOfStock ? 'Out of Stock' : product.availability}
            </span>
          </div>

          <h1
            className="mt-3 font-display text-3xl leading-tight text-[#14120F] sm:text-4xl md:text-5xl"
            dir="ltr"
          >
            {product.name}
          </h1>

          {/* 2. Price & Selected Region Note */}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
            <p className="tabular-nums text-xl tracking-[0.12em] text-[#14120F]">
              <span>{formatPrice(product.price)}</span>
              {hasSale && (
                <span className="ms-3 text-sm text-[#594630] line-through">
                  {formatPrice(regularUsd)}
                </span>
              )}
            </p>
            <p className="text-xs text-[#594630]">
              {currencyCode} · {pick(currentRegion.name)}
            </p>
          </div>
          {currencyCode !== 'USD' && (
            <p className="mt-1 text-[0.7rem] text-[#594630]">
              {formatUSD(product.price)} USD base · {t('estimatedConversionNote')}
            </p>
          )}

          <p className="mt-2 text-xs text-[#594630]">
            {product.leadTimeNote} · {pick(currentRegion.dispatchNote)}
          </p>

          {!isOutOfStock &&
            typeof product.stockQty === 'number' &&
            product.stockQty > 0 &&
            product.stockQty <= (product.lowStockThreshold ?? 3) && (
              <p className="mt-2 text-xs font-medium text-[#8A2331]">
                {t('lowStockNotice')} · Only {product.stockQty} left in atelier stock
              </p>
            )}

          {/* 3. Short Editorial Description */}
          <p className="mt-5 text-sm leading-relaxed text-[#29211C]" dir="ltr">
            {product.description}
          </p>

          <div className="hairline mt-6" />

          {/* 4. Unified Atelier Fabric Colour Shades Chart */}
          <div className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="eyebrow text-[#14120F]">
                {t('fabricShadeChart')} ({swatches.length})
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="h-3 w-3 rounded-full border border-[#14120F]/20"
                  style={{
                    background: activeSwatch?.gradient || activeHex,
                  }}
                />
                <span className="font-medium text-[#14120F]">{activeColour}</span>
                <span className="tabular-nums text-[0.65rem] text-[#594630]">
                  {activeHex}
                </span>
                <span className="text-[0.62rem] uppercase tracking-wider text-[#594630]">
                  ·{' '}
                  {activeSwatch?.availability === 'photographed' && !isCustomColourActive
                    ? t('photographedStatus')
                    : t('madeToOrderStatus')}
                </span>
              </div>
            </div>

            {/* 8 Colour Collection Filter Tabs */}
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setActiveShadeFamily('ALL')}
                className={`whitespace-nowrap shrink-0 border px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  activeShadeFamily === 'ALL'
                    ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                    : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#594630] hover:border-[#C2A477] hover:text-[#14120F]'
                }`}
              >
                {t('allShadesCount')} ({swatches.length})
              </button>
              {COLOUR_FAMILIES.map((family) => {
                const count = swatches.filter((s) => s.family === family).length;
                if (count === 0) return null;
                const active = activeShadeFamily === family;
                return (
                  <button
                    key={family}
                    type="button"
                    onClick={() => setActiveShadeFamily(family)}
                    className={`whitespace-nowrap shrink-0 border px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      active
                        ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                        : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#594630] hover:border-[#C2A477] hover:text-[#14120F]'
                    }`}
                  >
                    {family.replace(' Collection', '').replace(' & Special Shades', '')}
                  </button>
                );
              })}
            </div>

            {/* Unified Swatch Chart Grid (non-scrolling page flow) */}
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 border border-[#E8DCC8] bg-white/55 p-2.5 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {displayedChartSwatches.map((swatch) => {
                const isSelected = !isCustomColourActive && activeColour === swatch.name;
                return (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => handleSelectSwatch(swatch)}
                    aria-pressed={isSelected}
                    aria-label={`${t('colour')}: ${swatch.name} (${swatch.hex})`}
                    title={`${swatch.name} (${swatch.hex}) — ${swatch.family}`}
                    className={`flex items-center gap-2 border px-2 py-2 text-start transition-all duration-150 cursor-pointer ${
                      isSelected
                        ? 'border-[#14120F] bg-[#E8DCC8]/75 text-[#14120F] ring-1 ring-[#C2A477]'
                        : 'border-[#E8DCC8]/80 bg-[#F8F4EC]/80 text-[#29211C] hover:border-[#C2A477]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 shrink-0 rounded-full border border-[#14120F]/25 shadow-inner"
                      style={{ background: swatch.gradient || swatch.hex }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.7rem] font-medium leading-tight">
                        {swatch.name}
                      </span>
                      <span className="block truncate text-[10px] uppercase tracking-wider text-[#594630]">
                        {swatch.availability === 'photographed' ? 'Photographed' : 'Made to Order'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            {activeShadeFamily === 'ALL' && visibleChartSwatches.length > 9 && (
              <div className="mt-2 flex justify-start">
                <button
                  type="button"
                  onClick={() => setShowAllShades((v) => !v)}
                  className="text-xs text-[#594630] underline underline-offset-4 hover:text-[#14120F] cursor-pointer"
                >
                  {showAllShades
                    ? 'Show curated selection'
                    : `Show all ${visibleChartSwatches.length} atelier shades`}
                </button>
              </div>
            )}

            {product.customisation.supportsCustomColour &&
              recolourConfig.allowCustomColours && (
                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCustomColourBox((o) => !o)}
                    aria-expanded={showCustomColourBox}
                    className={`inline-flex h-9 items-center gap-1.5 border px-3 text-[0.6rem] tracking-[0.15em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showCustomColourBox || isCustomColourActive
                        ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                        : 'border-[#D4D0C8] bg-[#F8F4EC] text-[#14120F] hover:border-[#C2A477]'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5" strokeWidth={1.4} />
                    <span>{t('customShadeRequest')}</span>
                  </button>
                </div>
              )}

            {/* Custom Shade Picker Form */}
            {showCustomColourBox && (
              <form
                onSubmit={handleRequestCustomShade}
                className="mt-4 border border-[#C2A477]/60 bg-[#E8DCC8]/25 p-4"
              >
                <p className="eyebrow text-[0.58rem] text-[#14120F]">
                  {t('customShadeRequest')}
                </p>
                <p className="mt-1 text-[0.7rem] leading-relaxed text-[#594630]">
                  Choose a bespoke dye colour below. Custom dye selections are confirmed by our Atelier prior to production.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    type="color"
                    value={customColourHex}
                    onChange={(e) => setCustomColourHex(e.target.value.toUpperCase())}
                    aria-label="Choose custom hex colour"
                    className="h-9 w-12 cursor-pointer border border-[#D4D0C8] bg-transparent p-0.5"
                  />
                  <input
                    type="text"
                    value={customColourName}
                    onChange={(e) => setCustomColourName(e.target.value)}
                    placeholder="Shade name (e.g. Midnight Teal)"
                    maxLength={45}
                    className="min-w-[160px] flex-1 border-b border-[#D4D0C8] bg-transparent py-1.5 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                  <button
                    type="submit"
                    className={luxButtonClass('dark', 'px-4 py-2 text-[0.58rem]')}
                  >
                    Apply Shade
                  </button>
                </div>
              </form>
            )}

            {/* Honest fabric / photography confirmation note */}
            <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-[#594630]">
              <p>
                {activeSwatch?.availability === 'made-to-order' || isCustomColourActive
                  ? `${t('madeToOrderNote')} Selected: ${activeColour} (${activeHex}).`
                  : `${t('photographedEdition')} — ${activeColour}.`}
              </p>
            </div>
          </div>

          {/* 5. Paired Abaya Size + Number Selection + 6. Size Guide */}
          <div ref={sizeSectionRef} className="mt-7">
            <div className="flex items-center justify-between">
              <span className="eyebrow text-[#14120F]">
                {t('selectYourSize')} · {t('abayaLengthHint')}
              </span>
              <button
                type="button"
                onClick={() => setShowSizeGuide(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs text-[#594630] underline underline-offset-4 transition-colors hover:text-[#14120F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5 text-[#594630]" strokeWidth={1.4} />
                <span>{t('sizeGuide')}</span>
              </button>
            </div>

            <div
              className={`mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2 ${
                sizeError ? 'ring-1 ring-[#8A2331] p-1 bg-[#8A2331]/5' : ''
              }`}
              role="group"
              aria-label={t('selectYourSize')}
            >
              {availableSizes.map((spec) => {
                const isSelected = selectedSize === spec.code;
                return (
                  <button
                    key={spec.code}
                    type="button"
                    onClick={() => {
                      setSelectedSize(spec.code);
                      setSizeError(false);
                    }}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] whitespace-nowrap shrink-0 border px-1 py-2.5 text-center transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                        : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#14120F] hover:border-[#C2A477]'
                    }`}
                  >
                    <span className="block text-[0.7rem] font-medium tracking-[0.12em]">
                      {spec.label} / {spec.number}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[0.7rem]">
              {selectedSizeSpec ? (
                <p className="text-[#594630]">
                  Selected: <span className="font-medium text-[#14120F]">{selectedSizeSpec.code}</span>{' '}
                  · Length {selectedSizeSpec.lengthIn} ({selectedSizeSpec.lengthCm})
                </p>
              ) : (
                <p className={sizeError ? 'font-medium text-[#8A2331]' : 'text-[#594630]'}>
                  {sizeError ? t('selectSize') : 'Choose a paired abaya size & length.'}
                </p>
              )}
            </div>
          </div>

          {/* Optional Product Customisation Preferences */}
          <div className="mt-6 border border-[#E8DCC8] bg-[#F8F4EC]">
            <button
              type="button"
              onClick={() => setShowCustomisationPanel((o) => !o)}
              aria-expanded={showCustomisationPanel}
              className="flex w-full items-center justify-between px-4 py-3 text-start cursor-pointer"
            >
              <span className="eyebrow flex items-center gap-2 text-[0.6rem] text-[#14120F]">
                <Sparkles className="h-3.5 w-3.5 text-[#594630]" strokeWidth={1.4} />
                Personalised Tailoring &amp; Details
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#594630] transition-transform ${
                  showCustomisationPanel ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showCustomisationPanel && (
              <div className="space-y-4 border-t border-[#E8DCC8] p-4 text-xs">
                {product.customisation.embellishmentOptions.length > 0 && (
                  <label className="block">
                    <span className="eyebrow block text-[0.58rem] text-[#594630]">
                      {t('embellishmentPref')}
                    </span>
                    <select
                      value={embellishmentPref}
                      onChange={(e) => setEmbellishmentPref(e.target.value)}
                      className="mt-1.5 w-full border-b border-[#E8DCC8] bg-transparent py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                    >
                      {product.customisation.embellishmentOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {product.customisation.sleeveOptions.length > 0 && (
                  <label className="block">
                    <span className="eyebrow block text-[0.58rem] text-[#594630]">
                      {t('sleeveStylePref')}
                    </span>
                    <select
                      value={sleevePref}
                      onChange={(e) => setSleevePref(e.target.value)}
                      className="mt-1.5 w-full border-b border-[#E8DCC8] bg-transparent py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                    >
                      {product.customisation.sleeveOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {product.customisation.lengthOptions.length > 0 && (
                  <label className="block">
                    <span className="eyebrow block text-[0.58rem] text-[#594630]">
                      {t('lengthPref')}
                    </span>
                    <select
                      value={lengthPref}
                      onChange={(e) => setLengthPref(e.target.value)}
                      className="mt-1.5 w-full border-b border-[#E8DCC8] bg-transparent py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                    >
                      {product.customisation.lengthOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block">
                  <span className="eyebrow block text-[0.58rem] text-[#594630]">
                    Atelier Notes
                  </span>
                  <input
                    type="text"
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder={t('customNotesPlaceholder')}
                    className="mt-1.5 w-full border-b border-[#E8DCC8] bg-transparent py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* 7. Primary Buy Now & Add to Bag Action Bar */}
          <div ref={primaryCtaRef} className="mt-7 space-y-2.5">
            {isOutOfStock ? (
              <div className="border border-[#C2A477]/60 bg-[#E8DCC8]/35 px-4 py-3.5 text-center text-xs text-[#594630]">
                Currently Out of Stock — Request a bespoke commission or contact our Private Client team below.
              </div>
            ) : (
              <div className="flex flex-wrap items-stretch gap-2.5">
                <div className="flex items-center border border-[#E8DCC8] bg-[#F8F4EC]">
                  <button
                    type="button"
                    aria-label={t('decreaseQuantity')}
                    onClick={() => setQty((n) => Math.max(1, n - 1))}
                    className="flex h-12 w-10 items-center justify-center text-[#14120F] hover:bg-[#E8DCC8]/50 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span
                    className="w-8 text-center tabular-nums text-sm text-[#14120F]"
                    aria-label={t('quantity')}
                  >
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label={t('increaseQuantity')}
                    onClick={() =>
                      setQty((n) =>
                        Math.min(typeof product.stockQty === 'number' && product.stockQty > 0 ? product.stockQty : 20, n + 1)
                      )
                    }
                    className="flex h-12 w-10 items-center justify-center text-[#14120F] hover:bg-[#E8DCC8]/50 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="flex min-h-[48px] flex-1 items-center justify-center whitespace-nowrap border border-[#C2A477] bg-[#C2A477] px-5 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-[#14120F] transition-colors duration-200 hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                >
                  {t('buyNow')}
                </button>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={luxButtonClass('dark', 'flex-1 whitespace-nowrap min-h-[48px]')}
                >
                  {t('addToBag')}
                </button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-pressed={saved}
                aria-label={saved ? t('unsaveCreation') : t('saveCreation')}
                className={`flex h-11 items-center justify-center gap-2 border text-[0.62rem] tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                  saved
                    ? 'border-[#14120F] bg-[#E8DCC8]/55 text-[#14120F]'
                    : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#14120F] hover:border-[#C2A477]'
                }`}
              >
                <Heart
                  className="h-3.5 w-3.5"
                  strokeWidth={1.35}
                  fill={saved ? 'currentColor' : 'none'}
                />
                <span className="truncate">{saved ? t('wishlist') : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleCompare}
                aria-pressed={compared}
                aria-label={t('addToCompare')}
                className={`flex h-11 items-center justify-center gap-2 border text-[0.62rem] tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                  compared
                    ? 'border-[#14120F] bg-[#14120F] text-[#C2A477]'
                    : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#14120F] hover:border-[#C2A477]'
                }`}
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={1.35} />
                <span className="truncate">{t('addToCompare')}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label={t('shareCreation')}
                className="flex h-11 items-center justify-center gap-2 border border-[#E8DCC8] bg-[#F8F4EC] text-[0.62rem] tracking-[0.16em] uppercase text-[#14120F] transition-colors hover:border-[#C2A477] cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" strokeWidth={1.35} />
                <span className="truncate">Share</span>
              </button>
            </div>
          </div>

          {/* 8. Request Bespoke Version Button */}
          <button
            type="button"
            onClick={handleOpenBespokeModal}
            className={luxButtonClass('outline', 'mt-3 w-full')}
          >
            {t('requestBespokeCreation')}
          </button>

          {/* 9. WhatsApp Enquiry Button */}
          <a
            href={whatsAppHref}
            target="_blank"
            rel="noreferrer"
            onClick={() =>
              addEnquiry('contact', {
                channel: 'WhatsApp Product Concierge',
                garment: product.name,
                shade: `${activeColour} (${activeHex})`,
                size: selectedSize || 'To confirm',
                region: currentRegion.name.en,
              })
            }
            className={luxButtonClass('ghost-dark', 'mt-2.5 w-full')}
          >
            {t('whatsappEnquire')}
          </a>

          {/* Atelier Assurances Hairline Grid */}
          <div className="mt-7 grid grid-cols-2 gap-px border border-[#E8DCC8] bg-[#E8DCC8]">
            <div className="bg-[#F8F4EC] p-3.5">
              <div className="flex items-center gap-2 text-[0.62rem] font-medium uppercase tracking-[0.14em] text-[#14120F]">
                <Truck className="h-3.5 w-3.5 text-[#594630]" />
                <span>Global Express</span>
              </div>
              <p className="mt-1 text-[0.68rem] text-[#594630]">
                Complimentary insured courier worldwide
              </p>
            </div>
            <div className="bg-[#F8F4EC] p-3.5">
              <div className="flex items-center gap-2 text-[0.62rem] font-medium uppercase tracking-[0.14em] text-[#14120F]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#594630]" />
                <span>Atelier Authentic</span>
              </div>
              <p className="mt-1 text-[0.68rem] text-[#594630]">
                Hand-finished beadwork &amp; pure textiles
              </p>
            </div>
          </div>

          {/* Editorial Craftsmanship Storytelling Structure */}
          <div className="mt-10 space-y-6 border-t border-[#E8DCC8] pt-8" dir="ltr">
            <div>
              <h2 className="eyebrow text-[#594630]">{t('fabricAndDetails')}</h2>
              <p className="mt-2 text-sm font-medium text-[#14120F]">{product.fabric}</p>
              {product.embroideryDetails && (
                <p className="mt-1 text-xs text-[#594630]">{product.embroideryDetails}</p>
              )}
              <p className="mt-1 font-display text-base italic text-[#29211C]">
                {product.highlight}
              </p>
            </div>

            <div>
              <h2 className="eyebrow text-[#594630]">{t('theExperience')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#594630]">
                Thoughtfully composed for graceful drape and understated poise—offering complete coverage with coordinated styling for refined daywear and celebratory evenings.
              </p>
            </div>
          </div>

          {/* Product Information Accordions */}
          <div className="mt-8 border-t border-[#E8DCC8]">
            <details open className="group border-b border-[#E8DCC8]">
              <summary className="eyebrow flex cursor-pointer list-none items-center justify-between py-5 text-[#14120F]">
                {t('productInformation')}
                <span className="text-[#594630] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="pb-6 text-sm leading-relaxed text-[#594630]" dir="ltr">
                {product.sku && (
                  <p className="mb-2 text-xs text-[#594630]">
                    <span className="text-[#14120F]">SKU:</span> {product.sku}
                  </p>
                )}
                <p className="mb-3">
                  <span className="text-[#14120F]">{t('fabric')}:</span> {product.fabric}
                </p>
                <p className="mb-3">
                  <span className="text-[#14120F]">{t('colour')}:</span> {activeColour} ({activeHex}) ·{' '}
                  <span className="text-[#14120F]">{t('size')}:</span>{' '}
                  {availableSizes.map((s) => s.code).join(', ')}
                </p>
                <ul className="space-y-2">
                  {product.details.map((d) => (
                    <li key={d} className="flex items-start gap-3">
                      <span className="mt-2.5 h-px w-3 shrink-0 bg-[#C2A477]" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </details>

            <details className="group border-b border-[#E8DCC8]">
              <summary className="eyebrow flex cursor-pointer list-none items-center justify-between py-5 text-[#14120F]">
                {t('shipping')}
                <span className="text-[#594630] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="space-y-2 pb-6 text-sm leading-relaxed text-[#594630]" dir="ltr">
                <p>{product.shipping}</p>
                <p>{product.returns}</p>
              </div>
            </details>

            <details className="group border-b border-[#E8DCC8]">
              <summary className="eyebrow flex cursor-pointer list-none items-center justify-between py-5 text-[#14120F]">
                {t('care')}
                <span className="text-[#594630] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <div className="pb-6 text-sm leading-relaxed text-[#594630]">
                {t('careText')}
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* Related Creations */}
      {related.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-[#E8DCC8] px-6 py-20 md:px-8">
          <SectionHeading label={t('youMayLove')} title={t('related')} />
          <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-8 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Creations */}
      {recentProducts.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-[#E8DCC8] px-6 py-16 md:px-8">
          <SectionHeading label="MAISON SHAMIMA" title={t('recentlyViewed')} />
          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 md:gap-x-8 lg:grid-cols-4">
            {recentProducts.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Quick-Buy & Add Bar */}
      {showStickyBar && !isOutOfStock && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-2.5 border-t border-[#C2A477]/45 bg-[#F8F4EC]/95 px-3.5 py-2.5 shadow-lg backdrop-blur-md lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm text-[#14120F]" dir="ltr">
              {product.name}
            </p>
            <p className="truncate text-[0.62rem] text-[#594630]">
              {formatPrice(product.price)} · {activeColour}
              {selectedSize ? ` · ${selectedSize}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleBuyNow}
              className="whitespace-nowrap border border-[#C2A477] bg-[#C2A477] px-3 py-2 text-[0.6rem] font-medium uppercase tracking-[0.14em] text-[#14120F] cursor-pointer"
            >
              {t('buyNow')}
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className={luxButtonClass('dark', 'whitespace-nowrap px-3.5 py-2 text-[0.6rem]')}
            >
              {selectedSize ? t('addToBag') : 'Size'}
            </button>
          </div>
        </div>
      )}

      {/* THE MAISON SIZE GUIDE Interactive Modal */}
      <SizeGuideModal
        open={showSizeGuide}
        onClose={() => setShowSizeGuide(false)}
        productName={product.name}
        onSelectSize={(sizeCode) => {
          setSelectedSize(sizeCode);
          setSizeError(false);
        }}
      />

      <VideoModal
        item={reelFullscreen}
        onClose={() => setReelFullscreen(null)}
      />

      {/* REQUEST A BESPOKE CREATION Interactive Modal */}
      {showBespokeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t('requestBespokeCreation')}
        >
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto border border-[#C2A477]/50 bg-[#F8F4EC] p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => {
                setShowBespokeModal(false);
                modalPreviousFocusRef.current?.focus();
              }}
              aria-label={t('close')}
              className="absolute end-4 top-4 flex h-11 w-11 items-center justify-center text-[#594630] hover:text-[#14120F] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <BrandWordmark variant="crest" tone="dark" />
              <h2 className="mt-4 font-display text-2xl text-[#14120F] sm:text-3xl">
                {t('requestBespokeCreation')}
              </h2>
              <p className="mt-1 text-xs text-[#594630]" dir="ltr">
                {product.name} · {activeColour} ({activeHex})
                {selectedSize ? ` · Size ${selectedSize}` : ''}
              </p>
            </div>

            {bespokeRef ? (
              <div className="mt-8 border border-[#E8DCC8] bg-white/60 p-6 text-center">
                <Check className="mx-auto h-7 w-7 text-[#C2A477]" />
                <p className="eyebrow mt-3 text-[#594630]">{t('enquiryReference')}</p>
                <p className="mt-1 font-display text-2xl text-[#14120F]" dir="ltr">
                  {bespokeRef}
                </p>
                <p className="mt-4 text-sm text-[#594630]">{t('thanks')}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      `Bespoke Request (${bespokeRef})\n${bespokeMessage}\nFrom: ${bespokeName} (${bespokeEmail})`,
                      whatsappConfig.contactNumber
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className={luxButtonClass('dark')}
                  >
                    {t('continueWhatsApp')}
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowBespokeModal(false)}
                    className={luxButtonClass('outline')}
                  >
                    {t('close')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitBespokeModal} className="mt-6 space-y-4">
                <label className="block text-xs text-[#14120F]">
                  {t('formName')} *
                  <input
                    type="text"
                    required
                    value={bespokeName}
                    onChange={(e) => setBespokeName(e.target.value)}
                    className="mt-1 w-full border-b border-[#E8DCC8] bg-transparent py-2.5 text-sm outline-none focus:border-[#C2A477]"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs text-[#14120F]">
                    {t('formEmail')} *
                    <input
                      type="email"
                      required
                      value={bespokeEmail}
                      onChange={(e) => setBespokeEmail(e.target.value)}
                      className="mt-1 w-full border-b border-[#E8DCC8] bg-transparent py-2.5 text-sm outline-none focus:border-[#C2A477]"
                    />
                  </label>
                  <label className="block text-xs text-[#14120F]">
                    {t('formPhone')}
                    <input
                      type="tel"
                      value={bespokePhone}
                      onChange={(e) => setBespokePhone(e.target.value)}
                      className="mt-1 w-full border-b border-[#E8DCC8] bg-transparent py-2.5 text-sm outline-none focus:border-[#C2A477]"
                    />
                  </label>
                </div>

                <label className="block text-xs text-[#14120F]">
                  {t('formMessage')} *
                  <textarea
                    rows={4}
                    required
                    value={bespokeMessage}
                    onChange={(e) => setBespokeMessage(e.target.value)}
                    className="mt-1 w-full border border-[#E8DCC8] bg-transparent p-3 text-sm outline-none focus:border-[#C2A477]"
                  />
                </label>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button type="submit" className={luxButtonClass('dark', 'flex-1')}>
                    {t('requestBespokeCreation')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBespokeModal(false)}
                    className={luxButtonClass('outline')}
                  >
                    {t('close')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#14120F]/96 text-[#F8F4EC]"
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
        >
          <div className="flex items-center justify-between px-6 py-4">
            <span className="tabular-nums text-xs text-[#E8DCC8]">
              {activeImage + 1} / {product.images.length}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-label={zoomed ? t('zoomOut') : t('zoomIn')}
                className="flex h-11 w-11 items-center justify-center hover:text-[#C2A477] cursor-pointer"
              >
                {zoomed ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                  modalPreviousFocusRef.current?.focus();
                }}
                aria-label={t('close')}
                className="flex h-11 w-11 items-center justify-center hover:text-[#C2A477] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4">
            <button
              type="button"
              onClick={prevImage}
              aria-label={t('previousImage')}
              className="absolute start-4 z-10 flex h-11 w-11 items-center justify-center bg-[#14120F]/75 text-[#F8F4EC] hover:text-[#C2A477] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <LuxuryImage
              src={displayedMainUrl}
              alt={product.name}
              className={`max-h-[82vh] w-auto object-contain transition-transform duration-300 ${
                zoomed ? 'scale-150 cursor-zoom-out' : 'cursor-zoom-in'
              }`}
              onClick={() => setZoomed((z) => !z)}
            />

            <button
              type="button"
              onClick={nextImage}
              aria-label={t('nextImage')}
              className="absolute end-4 z-10 flex h-11 w-11 items-center justify-center bg-[#14120F]/75 text-[#F8F4EC] hover:text-[#C2A477] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
