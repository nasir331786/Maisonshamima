import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BESPOKE_IMAGE,
  COLLECTIONS,
  COLOUR_FAMILIES,
  COUTURE_CHAPTERS,
  CRAFTSMANSHIP_DETAIL_IMAGE,
  CRAFTSMANSHIP_MAIN_IMAGE,
  CRAFTSMANSHIP_PILLARS,
  FABRIC_SWATCH_SHOWCASE,
  HERO_IMAGE,
  JOURNAL_STORIES,
  PRODUCTS,
  SIGNATURE_SLUGS,
  STORY_ATELIER_IMAGE,
  TESTIMONIALS,
  getProductBySlug,
  type ColourFamily,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { BrandWordmark, LuxuryImage } from '../components/BrandWordmark';
import { MaisonPriveSection } from '../components/MaisonPriveSection';
import { AtelierMotionSection } from '../components/AtelierMotionSection';
import { WorldOfMaisonSection } from '../components/WorldOfMaisonSection';
import {
  LuxButton,
  Reveal,
  SectionHeading,
  SilkCurtainReveal,
} from '../components/Motion';
import { ProductCard } from '../components/ProductCard';

const LazyLuxury3DScene = lazy(() =>
  import('../components/Luxury3DScene').then((m) => ({ default: m.Luxury3DScene }))
);

gsap.registerPlugin(ScrollTrigger);

const SHOWCASE_FAMILIES = COLOUR_FAMILIES.filter((fam) =>
  FABRIC_SWATCH_SHOWCASE.some((item) => item.family === fam)
);

export function HomePage() {
  const { t, pick, lang } = useLang();
  const { videoConfig, trackEvent } = useStore();
  const reduced = useReducedMotion();
  const [fabricFamilyFilter, setFabricFamilyFilter] = useState<'ALL' | ColourFamily>('ALL');
  const [selectedFabricId, setSelectedFabricId] = useState<string>(
    FABRIC_SWATCH_SHOWCASE[0]?.id ?? ''
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [heroPlaying, setHeroPlaying] = useState<boolean>(!reduced);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  const heroRef = useRef<HTMLElement>(null);
  const heroZoomRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImgY = useTransform(heroProgress, [0, 1], ['0%', '14%']);

  const bespokeRef = useRef<HTMLElement>(null);
  const { scrollYProgress: bespokeProgress } = useScroll({
    target: bespokeRef,
    offset: ['start end', 'end start'],
  });
  const bespokeImgY = useTransform(bespokeProgress, [0, 1], ['-6%', '6%']);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const zoomEl = heroZoomRef.current;
    if (!zoomEl || reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        zoomEl,
        { scale: 1.07 },
        { scale: 1, duration: 2.6, ease: 'power2.out' }
      );
    }, heroZoomRef);
    return () => ctx.revert();
  }, [reduced]);

  const selectedHeroItem =
    videoConfig.hero.selectedVideoId !== 'campaign-default'
      ? videoConfig.items.find((item) => item.id === videoConfig.hero.selectedVideoId)
      : undefined;

  const activeHeroMp4 = selectedHeroItem?.videoUrl
    ? selectedHeroItem.videoUrl
    : isMobileViewport
      ? videoConfig.hero.mobileVideoUrl
      : videoConfig.hero.desktopVideoUrl;

  const activeHeroWebm = selectedHeroItem?.videoUrl
    ? selectedHeroItem.webmUrl
    : isMobileViewport
      ? videoConfig.hero.mobileWebmUrl
      : videoConfig.hero.desktopWebmUrl;

  const activeHeroPoster = selectedHeroItem?.posterUrl
    ? selectedHeroItem.posterUrl
    : isMobileViewport
      ? videoConfig.hero.mobilePosterUrl || HERO_IMAGE
      : videoConfig.hero.desktopPosterUrl || HERO_IMAGE;

  const showHeroVideo = Boolean(
    videoConfig.hero.enabled && !reduced && activeHeroMp4
  );

  const toggleHeroPlayback = () => {
    const el = heroVideoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const heroStatementText =
    lang === 'en' && videoConfig.hero.tagline
      ? videoConfig.hero.tagline
      : t('heroStatement');

  const newArrivals = PRODUCTS.filter((p) => p.badges.includes('New'))
    .slice(-4)
    .reverse();
  const filteredFabrics =
    fabricFamilyFilter === 'ALL'
      ? FABRIC_SWATCH_SHOWCASE
      : FABRIC_SWATCH_SHOWCASE.filter((item) => item.family === fabricFamilyFilter);
  const activeFabric =
    filteredFabrics.find((item) => item.id === selectedFabricId) ??
    filteredFabrics[0] ??
    FABRIC_SWATCH_SHOWCASE[0];

  return (
    <>
      {/* 1. CINEMATIC HERO CAMPAIGN + MAISON SHAMIMA WORDMARK */}
      <section
        ref={heroRef}
        className="relative h-[calc(100svh-5.2rem)] min-h-[600px] overflow-hidden bg-[#14120F]"
      >
        <motion.div
          style={reduced ? undefined : { y: heroImgY }}
          className="absolute inset-0 -top-[6%] h-[112%] w-full"
        >
          <div ref={heroZoomRef} className="relative h-full w-full will-change-transform">
            <LuxuryImage
              src={activeHeroPoster}
              alt="Maison Shamima luxury abaya couture campaign"
              fetchPriority="high"
              className="h-full w-full object-cover object-[center_24%]"
            />
            {showHeroVideo && (
              <video
                ref={heroVideoRef}
                key={activeHeroMp4}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                poster={activeHeroPoster}
                aria-label={videoConfig.hero.headline || 'Maison Shamima Campaign Film'}
                onPlay={() => setHeroPlaying(true)}
                onPause={() => setHeroPlaying(false)}
                className="absolute inset-0 h-full w-full object-cover object-[center_24%]"
              >
                {activeHeroWebm && <source src={activeHeroWebm} type="video/webm" />}
                <source
                  src={activeHeroMp4}
                  type={
                    activeHeroMp4.toLowerCase().endsWith('.webm')
                      ? 'video/webm'
                      : 'video/mp4'
                  }
                />
              </video>
            )}
          </div>
        </motion.div>
        <div className="absolute inset-0" style={{ background: 'var(--overlay-hero)' }} />

        {showHeroVideo && (
          <button
            type="button"
            onClick={toggleHeroPlayback}
            aria-label={heroPlaying ? t('heroPauseFilm') : t('heroPlayFilm')}
            aria-pressed={!heroPlaying}
            className="absolute bottom-5 end-5 z-20 flex h-10 items-center gap-2 border border-[#C2A477]/55 bg-[#14120F]/70 px-3.5 text-[0.62rem] tracking-[0.18em] uppercase text-[#F8F4EC] backdrop-blur-xs transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer sm:bottom-7 sm:end-7"
          >
            {heroPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('pauseVideo')}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">{t('playVideo')}</span>
              </>
            )}
          </button>
        )}

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col items-center justify-end px-6 pb-14 text-center text-[#F8F4EC] md:pb-20">
          <Reveal immediate>
            <BrandWordmark
              variant="crest"
              tone="light"
              showDescriptor
              className="mb-4"
            />
            <h1 className="mx-auto mt-2 max-w-4xl font-display text-4xl leading-[1.06] font-light sm:text-6xl md:text-7xl lg:text-[5rem]">
              {t('heroTitle')}
            </h1>
            <p className="mt-4 font-display text-xl italic text-[#C2A477] md:text-2xl rtl:not-italic">
              {heroStatementText}
            </p>
            <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#F8F4EC]/85">
              {t('heroBody')}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <LuxButton
                to="/shop"
                variant="light"
                onClick={() =>
                  trackEvent('collection_click', { source: 'hero', target: '/shop' })
                }
              >
                {t('ctaDiscover')}
              </LuxButton>
              <LuxButton
                to="/bespoke"
                variant="ghost-light"
                onClick={() =>
                  trackEvent('collection_click', { source: 'hero', target: '/bespoke' })
                }
              >
                {t('ctaBespoke')}
              </LuxButton>
            </div>
          </Reveal>
        </div>
      </section>

      {/* VIP ATELIER DISTINCTION BAR */}
      <section className="border-b border-[#E8DCC8] bg-[#F8F4EC]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#E8DCC8] md:grid-cols-4 md:divide-y-0">
          <div className="px-6 py-5 text-center">
            <p className="eyebrow text-[0.58rem] text-[#806747]">32-Shade Fabric Chart</p>
            <p className="mt-1 font-display text-base text-[#14120F]">
              Unified Across Every Abaya
            </p>
          </div>
          <div className="px-6 py-5 text-center">
            <p className="eyebrow text-[0.58rem] text-[#806747]">Gulf Tailored Sizing</p>
            <p className="mt-1 font-display text-base text-[#14120F]">
              XS / 52 Through XL / 60
            </p>
          </div>
          <div className="px-6 py-5 text-center">
            <p className="eyebrow text-[0.58rem] text-[#806747]">Direct Website Orders</p>
            <p className="mt-1 font-display text-base text-[#14120F]">
              Instant Express Checkout
            </p>
          </div>
          <div className="px-6 py-5 text-center">
            <p className="eyebrow text-[0.58rem] text-[#806747]">Complimentary Courier</p>
            <p className="mt-1 font-display text-base text-[#14120F]">
              Worldwide Insured Delivery
            </p>
          </div>
        </div>
      </section>

      {/* 2. NEW ARRIVALS */}
      <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
        <Reveal>
          <SectionHeading label={t('justArrived')} title={t('newArrivals')} />
        </Reveal>
        <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-8 lg:grid-cols-4">
          {newArrivals.map((product, idx) => (
            <Reveal key={product.slug} delay={idx * 95}>
              <ProductCard product={product} priority={idx < 2} />
            </Reveal>
          ))}
        </div>
        <div className="mt-14 text-center">
          <LuxButton to="/new-arrivals" variant="outline">
            {t('viewAll')}
          </LuxButton>
        </div>
      </section>

      {/* 3. COLLECTIONS SHOWCASE + STREAMLINED COUTURE CHAPTER INDEX */}
      <section className="bg-[#E8DCC8]/45 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <Reveal>
            <SectionHeading label={t('explore')} title={t('shopByCollection')} />
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {COLLECTIONS.map((col, idx) => (
              <Reveal
                key={col.slug}
                delay={idx * 105}
                className={idx % 2 === 1 ? 'lg:mt-14' : ''}
              >
                <Link
                  to={`/collections/${col.slug}`}
                  onClick={() =>
                    trackEvent('collection_click', {
                      source: 'home-collections',
                      target: `/collections/${col.slug}`,
                      collection: col.slug,
                    })
                  }
                  className="group block"
                >
                  <SilkCurtainReveal className="relative aspect-[3/4] border border-[#D4D0C8]/70 bg-[#E8DCC8]/50">
                    <LuxuryImage
                      src={col.image}
                      alt={pick(col.name)}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]"
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: 'var(--overlay-card)' }}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-center text-[#F8F4EC]">
                      <p
                        className="text-lg text-[#C2A477]"
                        style={{ fontFamily: 'var(--font-arabic)' }}
                      >
                        {col.arabicWord}
                      </p>
                      <h3 className="mt-1 font-display text-3xl">{pick(col.name)}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#F8F4EC]/85">
                        {pick(col.tagline)}
                      </p>
                      <p className="eyebrow mt-4 text-[#E8DCC8]">{t('discover')}</p>
                    </div>
                  </SilkCurtainReveal>
                </Link>
              </Reveal>
            ))}
          </div>

          {/* Streamlined 6-Chapter Couture Navigation Strip */}
          <div className="mt-16 border-t border-[#D4D0C8] pt-8">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3 lg:grid-cols-6">
              {COUTURE_CHAPTERS.map((chap, idx) => (
                <Link
                  key={chap.id}
                  to={chap.to}
                  onClick={() =>
                    trackEvent('collection_click', {
                      source: 'home-chapters',
                      target: chap.to,
                      chapter: chap.id,
                    })
                  }
                  className="group border-b border-transparent pb-2 transition-colors hover:border-[#C2A477]"
                >
                  <p className="eyebrow text-[0.58rem] text-[#594630]">0{idx + 1}</p>
                  <p className="mt-1 font-display text-lg text-[#14120F] transition-colors group-hover:text-[#594630]">
                    {pick(chap.title)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CRAFTSMANSHIP & ARCHITECTURAL 3D STUDY (UNIFIED SECTION) */}
      <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
        <div className="grid items-center gap-14 md:grid-cols-12">
          <Reveal className="relative md:col-span-6">
            <SilkCurtainReveal className="w-[82%]">
              <LuxuryImage
                src={CRAFTSMANSHIP_MAIN_IMAGE}
                alt="Maison Shamima pure silk Swarovski embellished abaya"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover"
              />
            </SilkCurtainReveal>
            <LuxuryImage
              src={CRAFTSMANSHIP_DETAIL_IMAGE}
              alt="Cascading crystal beadwork detail"
              loading="lazy"
              className="absolute -bottom-8 end-0 aspect-[3/4] w-[42%] border-8 border-[#F8F4EC] object-cover shadow-lg"
            />
          </Reveal>

          <Reveal className="md:col-span-5 md:col-start-8" delay={120}>
            <p className="eyebrow text-[#594630]">{t('makersHand')}</p>
            <h2 className="mt-4 font-display text-4xl leading-tight text-[#14120F] md:text-5xl">
              {t('craftTitle')}
            </h2>
            <div className="hairline mt-6" />
            <p className="mt-6 text-sm leading-relaxed text-[#594630] md:text-base">
              {t('craftBody1')}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#594630] md:text-base">
              {t('craftBody2')}
            </p>

            <dl className="mt-8 space-y-3 border-t border-[#E8DCC8] pt-6">
              {CRAFTSMANSHIP_PILLARS.map((pillar) => (
                <div key={pillar.number} className="flex items-baseline gap-4">
                  <dt className="tabular-nums text-xs text-[#806747]">{pillar.number}.</dt>
                  <dd className="text-sm text-[#14120F]">{pick(pillar.title)}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-9 flex flex-wrap gap-3">
              <LuxButton to="/craftsmanship" variant="outline">
                {t('discoverCraft')}
              </LuxButton>
              <LuxButton to="/bespoke" variant="dark">
                {t('ctaBespoke')}
              </LuxButton>
            </div>
          </Reveal>
        </div>

        {/* Integrated Architectural Proportion & Draped Silk 3D Study */}
        <div className="mt-20 grid items-center gap-8 border border-[#E8DCC8] bg-[#E8DCC8]/30 p-6 md:grid-cols-12 md:p-10">
          <div className="md:col-span-5">
            <p className="eyebrow text-[#594630]">{t('atelierShowcaseLabel')}</p>
            <h3 className="mt-3 font-display text-3xl leading-tight text-[#14120F]">
              {t('atelierShowcaseTitle')}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#594630]">
              {t('atelierShowcaseBody')}
            </p>
          </div>
          <div className="h-[280px] w-full sm:h-[320px] md:col-span-7">
            <Suspense
              fallback={
                <div
                  className="flex h-full w-full items-center justify-center border border-[#E8DCC8] bg-[#F8F4EC]/70 text-xs tracking-widest uppercase text-[#594630]"
                  aria-hidden="true"
                >
                  {t('atelierShowcaseLabel')}
                </div>
              }
            >
              <LazyLuxury3DScene
                variant="atelier-arch"
                tone="light"
                className="h-full w-full"
              />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 5. EXPLORE COLOURS AND FABRICS — CHOOSE YOUR SIGNATURE SHADE */}
      <section className="border-t border-[#E8DCC8] bg-[#F8F4EC] py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <Reveal>
            <SectionHeading
              label={t('exploreColoursFabrics')}
              title={t('chooseSignatureShade')}
            />
          </Reveal>

          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            {(['ALL', ...SHOWCASE_FAMILIES] as const).map((fam) => {
              const active = fabricFamilyFilter === fam;
              return (
                <button
                  key={fam}
                  type="button"
                  onClick={() => {
                    setFabricFamilyFilter(fam);
                    const firstInGroup =
                      fam === 'ALL'
                        ? FABRIC_SWATCH_SHOWCASE[0]
                        : FABRIC_SWATCH_SHOWCASE.find((s) => s.family === fam);
                    if (firstInGroup) setSelectedFabricId(firstInGroup.id);
                  }}
                  className={`eyebrow border px-4 py-2 text-[0.6rem] transition-colors cursor-pointer ${
                    active
                      ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                      : 'border-[#D4D0C8] bg-[#F8F4EC] text-[#594630] hover:border-[#C2A477] hover:text-[#14120F]'
                  }`}
                >
                  {fam === 'ALL' ? t('all') : fam}
                </button>
              );
            })}
          </div>

          <div className="mt-12 grid items-center gap-10 lg:grid-cols-12">
            {/* Active Fabric Preview Photo */}
            <div className="lg:col-span-5">
              {activeFabric && (
                <div className="border border-[#C2A477]/45 bg-[#E8DCC8]/25 p-4">
                  <div className="aspect-[3/4] overflow-hidden bg-[#E8DCC8]/40">
                    <LuxuryImage
                      src={activeFabric.image}
                      alt={activeFabric.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700"
                    />
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-5 w-5 rounded-full border border-[#14120F]/20"
                        style={{
                          background: activeFabric.gradient || activeFabric.hex,
                        }}
                      />
                      <div>
                        <p className="font-display text-xl text-[#14120F]" dir="ltr">
                          {activeFabric.name}
                        </p>
                        <p className="text-xs text-[#594630]">
                          {pick(activeFabric.fabricNote)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-5">
                    <LuxButton
                      to={`/product/${activeFabric.targetSlug}`}
                      variant="outline"
                      className="w-full"
                    >
                      {t('discover')}
                    </LuxButton>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive Swatch Gallery Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-7">
              {filteredFabrics.map((item) => {
                const isSelected = activeFabric?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedFabricId(item.id)}
                    className={`group flex flex-col border p-3 text-start transition-all duration-300 cursor-pointer ${
                      isSelected
                        ? 'border-[#C2A477] bg-[#E8DCC8]/45 shadow-sm'
                        : 'border-[#E8DCC8] bg-[#F8F4EC] hover:border-[#C2A477]/70'
                    }`}
                  >
                    <div className="aspect-[4/5] w-full overflow-hidden bg-[#E8DCC8]/30">
                      <LuxuryImage
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#14120F]/20"
                        style={{ background: item.gradient || item.hex }}
                      />
                      <span className="truncate font-display text-sm text-[#14120F]" dir="ltr">
                        {item.name}
                      </span>
                    </div>
                    <span className="eyebrow mt-1 truncate text-[0.54rem] text-[#594630]">
                      {item.family}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. THE WORLD OF MAISON SHAMIMA — SIX COUTURE CHAPTERS */}
      <WorldOfMaisonSection />

      {/* 7. SIGNATURE COUTURE */}
      <section className="border-t border-[#E8DCC8] bg-[#F8F4EC] py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <Reveal>
            <SectionHeading label={t('signatureLabel')} title={t('signatureTitle')} />
          </Reveal>
          <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-8 lg:grid-cols-4">
            {SIGNATURE_SLUGS.map((slug, idx) => {
              const product = getProductBySlug(slug);
              if (!product) return null;
              return (
                <Reveal key={slug} delay={idx * 100}>
                  <ProductCard product={product} />
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. ATELIER IN MOTION — COUTURE & BEADWORK REELS */}
      <AtelierMotionSection tone="light" />

      {/* 7. BESPOKE COUTURE EXPERIENCE */}
      <section
        ref={bespokeRef}
        className="relative overflow-hidden bg-[#14120F] text-[#F8F4EC]"
      >
        <motion.div
          style={reduced ? undefined : { y: bespokeImgY }}
          className="absolute inset-0 -top-[8%] h-[116%] w-full"
        >
          <LuxuryImage
            src={BESPOKE_IMAGE}
            alt="Maison Shamima bespoke bridal abaya couture"
            loading="lazy"
            className="h-full w-full object-cover opacity-40"
          />
        </motion.div>
        <div className="relative mx-auto max-w-4xl px-6 py-28 text-center md:py-36">
          <Reveal>
            <p
              className="text-2xl text-[#C2A477]"
              style={{ fontFamily: 'var(--font-arabic)' }}
            >
              خِيَاطَة
            </p>
            <p className="eyebrow mt-4 text-[#E8DCC8]">{t('bespokeLabel')}</p>
            <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl md:text-6xl">
              {t('bespokeTitle')}
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-[#F8F4EC]/85 md:text-base">
              {t('bespokeBody')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs tracking-[0.16em] uppercase text-[#E8DCC8]">
              <Link to="/bespoke?garment=Bespoke%20Abaya" className="transition-colors hover:text-[#C2A477]">
                Bespoke Abayas
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/collections/handbeaded" className="transition-colors hover:text-[#C2A477]">
                Handbeaded Abayas
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/collections/crystal-lace" className="transition-colors hover:text-[#C2A477]">
                Crystal Lace Abayas
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                to="/collections/bridal"
                className="transition-colors hover:text-[#C2A477]"
              >
                Bridal Abayas
              </Link>
              <span aria-hidden="true">·</span>
              <Link to="/contact" className="transition-colors hover:text-[#C2A477]">
                Private Abaya Consultation
              </Link>
            </div>

            <div className="mt-10">
              <LuxButton to="/bespoke" variant="light">
                {t('bespokeCta')}
              </LuxButton>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. BRAND STORY — AN EXPRESSION OF TIMELESS ELEGANCE */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 py-20 md:grid-cols-2 md:px-8 md:py-28">
        <Reveal className="order-2 md:order-1">
          <p className="eyebrow text-[#594630]">{t('philosophyLabel')}</p>
          <h2 className="mt-4 font-display text-4xl leading-tight text-[#14120F] md:text-5xl">
            {t('philosophyTitle')}
          </h2>
          <div className="hairline mt-6" />
          <p className="mt-6 text-sm leading-relaxed text-[#594630] md:text-base">
            {t('philosophy1')}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[#594630] md:text-base">
            {t('philosophy2')}
          </p>
          <p className="mt-4 font-display text-xl italic text-[#29211C] rtl:not-italic">
            {t('philosophy3')}
          </p>
          <div className="mt-9">
            <LuxButton to="/our-story" variant="outline">
              {t('readStory')}
            </LuxButton>
          </div>
        </Reveal>

        <Reveal className="order-1 md:order-2" delay={120}>
          <SilkCurtainReveal>
            <LuxuryImage
              src={STORY_ATELIER_IMAGE}
              alt="Maison Shamima luxury abaya couture atelier showcase"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
            />
          </SilkCurtainReveal>
        </Reveal>
      </section>

      {/* 9. CLIENT WORDS — ESPRESSO NOIR BAND */}
      <section className="bg-[#29211C] py-20 text-[#F8F4EC] md:py-28">
        <div className="mx-auto max-w-7xl px-6 md:px-8">
          <Reveal>
            <SectionHeading label={t('clientsLabel')} title={t('clientsTitle')} light />
          </Reveal>
          <div className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {TESTIMONIALS.map((item, idx) => (
              <Reveal
                key={item.name}
                delay={idx * 100}
                className="border-t border-[#C2A477]/40 pt-7"
              >
                <p
                  className="font-display text-lg leading-relaxed italic text-[#F8F4EC]/90"
                  dir="ltr"
                >
                  “{item.quote}”
                </p>
                <p className="eyebrow mt-6 text-[#C2A477]">{item.name}</p>
                <p className="mt-1 text-xs text-[#E8DCC8]/80">{item.city}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 10. EDITORIAL JOURNAL & LOOKBOOK STORIES */}
      <section className="mx-auto max-w-7xl px-6 py-20 md:px-8 md:py-28">
        <Reveal>
          <SectionHeading label={t('journalLabel')} title={t('journalTitle')} />
        </Reveal>
        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {JOURNAL_STORIES.map((story, idx) => (
            <Reveal key={story.slug} delay={idx * 100}>
              <Link to={`/our-story#${story.slug}`} className="group block">
                <SilkCurtainReveal className="aspect-[4/5] bg-[#E8DCC8]/40">
                  <LuxuryImage
                    src={story.image}
                    alt={pick(story.title)}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[1600ms] ease-out group-hover:scale-[1.04]"
                  />
                </SilkCurtainReveal>
                <p className="eyebrow mt-5 text-[#594630]">{pick(story.category)}</p>
                <h3 className="mt-2 font-display text-2xl text-[#14120F] transition-colors group-hover:text-[#594630]">
                  {pick(story.title)}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#594630]">
                  {pick(story.excerpt)}
                </p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 11. MAISON SHAMIMA PRIVÉ — PRIVATE CLIENT & PERSONAL COUTURE */}
      <MaisonPriveSection />
    </>
  );
}
