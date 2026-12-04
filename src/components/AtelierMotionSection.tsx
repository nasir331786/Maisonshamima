import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  ATELIER_FILMS,
  type AtelierFilmCategory,
} from '../data/catalog';
import type { ShowcaseVideoItem } from '../data/videoLibrary';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxButton, Reveal, SectionHeading } from './Motion';
import { VideoModal } from './VideoModal';

type FilterValue = 'all' | AtelierFilmCategory;

export function AtelierMotionSection({
  id = 'atelier-films',
  tone = 'dark',
}: {
  id?: string;
  tone?: 'dark' | 'light';
}) {
  const isLight = tone === 'light';
  const { t, pick } = useLang();
  const { trackEvent } = useStore();
  const reduced = useReducedMotion();

  const [filter, setFilter] = useState<FilterValue>('all');
  const [activeId, setActiveId] = useState<string>(ATELIER_FILMS[0].id);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progressPct, setProgressPct] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [fullscreenItem, setFullscreenItem] = useState<ShowcaseVideoItem | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const trackedViewsRef = useRef<Set<string>>(new Set());
  const trackedCompletesRef = useRef<Set<string>>(new Set());

  const visibleFilms = useMemo(
    () =>
      filter === 'all'
        ? ATELIER_FILMS
        : ATELIER_FILMS.filter((film) => film.category === filter),
    [filter]
  );

  const activeFilm =
    visibleFilms.find((film) => film.id === activeId) ??
    visibleFilms[0] ??
    ATELIER_FILMS[0];

  const activeIndex = visibleFilms.findIndex((f) => f.id === activeFilm.id);

  // IntersectionObserver (>= 60% visible) for muted Reels autoplay and automatic off-screen pause
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.6;
        setIsInView(visible);
      },
      { threshold: [0, 0.35, 0.6, 0.85] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load new reel on activeFilm change
  useEffect(() => {
    const el = videoRef.current;
    setProgressPct(0);
    setPlaying(false);
    if (!el) return;
    el.muted = muted;
    el.load();
  }, [activeFilm.videoUrl]);

  // Synchronize muted attribute smoothly
  useEffect(() => {
    const el = videoRef.current;
    if (el) {
      el.muted = muted;
    }
  }, [muted]);

  // Autoplay while stage >= 60% in view and pause when off-screen or modal opens
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (fullscreenItem || !isInView) {
      if (!el.paused) el.pause();
      return;
    }
    if (!reduced && !userPaused) {
      el.muted = muted;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setPlaying(false);
        });
      }
    }
  }, [isInView, reduced, userPaused, fullscreenItem, activeFilm.videoUrl]);

  const handleSelectFilm = useCallback(
    (filmId: string) => {
      setUserPaused(false);
      setActiveId(filmId);
    },
    []
  );

  const handleStep = useCallback(
    (delta: number) => {
      if (visibleFilms.length === 0) return;
      const nextIdx = (activeIndex + delta + visibleFilms.length) % visibleFilms.length;
      handleSelectFilm(visibleFilms[nextIdx].id);
    },
    [activeIndex, handleSelectFilm, visibleFilms]
  );

  const togglePlayPause = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      setUserPaused(false);
      el.play().catch(() => {});
    } else {
      setUserPaused(true);
      el.pause();
    }
  };

  const toggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    const el = videoRef.current;
    if (el) {
      el.muted = nextMuted;
      if (!nextMuted && el.paused) {
        setUserPaused(false);
        el.play().catch(() => {});
      }
    }
  };

  const openFullscreen = () => {
    const el = videoRef.current;
    if (el && !el.paused) el.pause();
    const mappedCategory =
      activeFilm.category === 'crystal-lace'
        ? 'crystal-lace'
        : activeFilm.category === 'lookbook'
          ? 'occasion-abaya'
          : 'hand-embroidery';
    setFullscreenItem({
      id: activeFilm.id,
      number: activeFilm.number,
      category: mappedCategory,
      title: activeFilm.title,
      subtitle: activeFilm.shade,
      description: activeFilm.note,
      captionText: `${pick(activeFilm.shade)} · ${activeFilm.duration}`,
      videoUrl: activeFilm.videoUrl,
      posterUrl: activeFilm.posterUrl,
      duration: activeFilm.duration,
      displayOrder: activeIndex + 1,
      enabled: true,
      isPlaceholder: false,
      collectionLink: activeFilm.to,
      collectionLabel: {
        en: t('atelierFilmExplorePiece'),
        ar: t('atelierFilmExplorePiece'),
      },
    });
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const pt = e.touches[0];
    if (!pt) return;
    touchStartRef.current = { x: pt.clientX, y: pt.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const pt = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !pt) return;
    const dx = pt.clientX - start.x;
    const dy = pt.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 45) return;
    // Vertical swipe up -> next reel; vertical swipe down -> previous reel; horizontal swipe follows RTL/LTR direction
    if (absY >= absX) {
      handleStep(dy < 0 ? 1 : -1);
    } else {
      handleStep(dx < 0 ? 1 : -1);
    }
  };

  const categories: { value: FilterValue; label: string }[] = [
    { value: 'all', label: t('atelierFilmAll') },
    { value: 'handbeaded', label: t('atelierFilmBeadwork') },
    { value: 'crystal-lace', label: t('atelierFilmLace') },
    { value: 'lookbook', label: t('atelierFilmLookbook') },
  ];

  return (
    <section
      id={id}
      className={
        isLight
          ? 'border-t border-[#E8DCC8] bg-[#E8DCC8]/35 py-20 text-[#14120F] md:py-28'
          : 'bg-[#14120F] py-20 text-[#F8F4EC] md:py-28'
      }
    >
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <Reveal>
          <SectionHeading
            label={t('atelierFilmEyebrow')}
            title={t('atelierFilmTitle')}
            light={!isLight}
          />
          <p
            className={`mx-auto mt-5 max-w-2xl text-center text-sm leading-relaxed ${
              isLight ? 'text-[#594630]' : 'text-[#E8DCC8]/80'
            }`}
          >
            {t('atelierFilmBody')}
          </p>
        </Reveal>

        {/* Abaya Reel Category Filter Buttons */}
        <div className="mt-9 flex flex-wrap justify-center gap-2.5">
          {categories.map((cat) => {
            const isSelected = filter === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => {
                  setFilter(cat.value);
                  const firstMatch =
                    cat.value === 'all'
                      ? ATELIER_FILMS[0]
                      : ATELIER_FILMS.find((f) => f.category === cat.value);
                  if (firstMatch) {
                    setUserPaused(false);
                    setActiveId(firstMatch.id);
                  }
                }}
                className={`eyebrow whitespace-nowrap shrink-0 border px-4 py-2 text-[0.6rem] transition-colors duration-200 cursor-pointer ${
                  isSelected
                    ? isLight
                      ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                      : 'border-[#C2A477] bg-[#C2A477] text-[#14120F]'
                    : isLight
                      ? 'border-[#D4D0C8] bg-[#F8F4EC] text-[#594630] hover:border-[#C2A477] hover:text-[#14120F]'
                      : 'border-[#C2A477]/35 bg-transparent text-[#E8DCC8] hover:border-[#C2A477] hover:text-[#F8F4EC]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="mt-12 grid items-start gap-10 lg:grid-cols-12">
          {/* Primary Vertical 9:16 Reels Discovery Stage (Single Active Video) */}
          <div className="lg:col-span-5" ref={stageRef}>
            <div
              className={`mx-auto max-w-[360px] border p-3 ${
                isLight
                  ? 'border-[#C2A477]/50 bg-[#F8F4EC]'
                  : 'border-[#C2A477]/40 bg-[#0D0B09]'
              }`}
            >
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative aspect-[9/16] w-full overflow-hidden bg-[#14120F]"
              >
                <video
                  ref={videoRef}
                  key={activeFilm.videoUrl}
                  src={activeFilm.videoUrl}
                  poster={activeFilm.posterUrl}
                  playsInline
                  loop
                  muted={muted}
                  preload="metadata"
                  aria-label={pick(activeFilm.title)}
                  onClick={togglePlayPause}
                  onPlay={() => {
                    setPlaying(true);
                    if (!trackedViewsRef.current.has(activeFilm.id)) {
                      trackedViewsRef.current.add(activeFilm.id);
                      trackEvent('video_view', {
                        source: 'reels-stage',
                        filmId: activeFilm.id,
                        title: activeFilm.title.en,
                      });
                    }
                  }}
                  onPause={() => setPlaying(false)}
                  onTimeUpdate={(e) => {
                    const el = e.currentTarget;
                    if (el.duration > 0) {
                      const pct = Math.min(100, (el.currentTime / el.duration) * 100);
                      setProgressPct(pct);
                      if (pct >= 85 && !trackedCompletesRef.current.has(activeFilm.id)) {
                        trackedCompletesRef.current.add(activeFilm.id);
                        trackEvent('video_complete', {
                          source: 'reels-stage',
                          filmId: activeFilm.id,
                          title: activeFilm.title.en,
                        });
                      }
                    }
                  }}
                  className="h-full w-full cursor-pointer object-cover"
                />

                {/* Top Reel Progress Bar */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-[#14120F]/45"
                >
                  <div
                    className="h-full bg-[#C2A477] transition-[width] duration-150 ease-linear"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {/* Top Overlay Bar: Index + Controls */}
                <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <span className="tabular-nums border border-[#C2A477]/45 bg-[#14120F]/75 px-2 py-1 text-[0.58rem] tracking-[0.2em] text-[#F8F4EC] backdrop-blur-xs">
                    {activeFilm.number} / {String(visibleFilms.length).padStart(2, '0')}
                  </span>

                  <div className="pointer-events-auto flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label={playing ? t('pauseVideo') : t('playVideo')}
                      className="flex h-8 w-8 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      {playing ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={toggleSound}
                      aria-label={muted ? t('unmuteAudio') : t('muteAudio')}
                      className="flex h-8 w-8 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      {muted ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={openFullscreen}
                      aria-label={t('fullscreenFilm')}
                      className="flex h-8 w-8 items-center justify-center border border-[#C2A477]/55 bg-[#14120F]/75 text-[#F8F4EC] backdrop-blur-xs transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Center Play Prompt Only When Paused */}
                {!playing && (
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={t('playVideo')}
                    className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center border border-[#C2A477]/80 bg-[#14120F]/65 text-[#F8F4EC] backdrop-blur-xs transition-colors hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                  </button>
                )}

                {/* Bottom Gradient Shade Caption */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14120F]/85 via-[#14120F]/25 to-transparent px-3.5 pt-10 pb-3 text-[#F8F4EC]">
                  <p className="eyebrow text-[0.54rem] text-[#C2A477]">
                    {pick(activeFilm.shade)} · {activeFilm.duration}
                  </p>
                  <p className="mt-0.5 truncate font-display text-lg">
                    {pick(activeFilm.title)}
                  </p>
                </div>
              </div>

              <div
                className={`mt-4 flex items-center justify-between gap-3 border-t px-1 pt-3.5 ${
                  isLight ? 'border-[#E8DCC8]' : 'border-[#C2A477]/20'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`eyebrow truncate text-[0.58rem] ${
                      isLight ? 'text-[#594630]' : 'text-[#C2A477]'
                    }`}
                  >
                    {activeFilm.number} · {pick(activeFilm.shade)}
                  </p>
                  <h3
                    className={`mt-1 truncate font-display text-2xl ${
                      isLight ? 'text-[#14120F]' : 'text-[#F8F4EC]'
                    }`}
                  >
                    {pick(activeFilm.title)}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    aria-label={t('atelierFilmPrev')}
                    className={`flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                      isLight
                        ? 'border-[#D4D0C8] text-[#14120F] hover:border-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]'
                        : 'border-[#C2A477]/35 text-[#E8DCC8] hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F]'
                    }`}
                  >
                    <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStep(1)}
                    aria-label={t('atelierFilmNext')}
                    className={`flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                      isLight
                        ? 'border-[#D4D0C8] text-[#14120F] hover:border-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]'
                        : 'border-[#C2A477]/35 text-[#E8DCC8] hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F]'
                    }`}
                  >
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </button>
                </div>
              </div>

              <p
                className={`mt-2 px-1 text-xs leading-relaxed ${
                  isLight ? 'text-[#594630]' : 'text-[#E8DCC8]/75'
                }`}
              >
                {pick(activeFilm.note)}
              </p>

              <p
                className={`mt-1.5 px-1 text-[0.65rem] ${
                  isLight ? 'text-[#594630]' : 'text-[#C2A477]/75'
                }`}
              >
                {t('swipeReelsHint')}
              </p>

              <div className="mt-4 px-1 pb-1">
                <LuxButton
                  to={activeFilm.to}
                  variant={isLight ? 'dark' : 'light'}
                  onClick={() =>
                    trackEvent('collection_click', {
                      source: 'atelier-reels',
                      target: activeFilm.to,
                      filmId: activeFilm.id,
                    })
                  }
                  className="w-full"
                >
                  {t('atelierFilmExplorePiece')}
                </LuxButton>
              </div>
            </div>
          </div>

          {/* All Vertical Reel Selector Cards */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
              {visibleFilms.map((film) => {
                const isSelected = film.id === activeFilm.id;
                return (
                  <button
                    key={film.id}
                    type="button"
                    onClick={() => handleSelectFilm(film.id)}
                    aria-pressed={isSelected}
                    className={`group flex flex-col border p-2 text-start transition-colors duration-200 cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'border-[#14120F] bg-[#F8F4EC] shadow-sm'
                          : 'border-[#C2A477] bg-[#29211C]/75'
                        : isLight
                          ? 'border-[#E8DCC8] bg-[#F8F4EC]/75 hover:border-[#C2A477]'
                          : 'border-[#C2A477]/20 bg-[#1B1814] hover:border-[#C2A477]/65'
                    }`}
                  >
                    <div className="relative aspect-[9/16] w-full overflow-hidden bg-[#0D0B09]">
                      <img
                        src={film.posterUrl}
                        alt={pick(film.title)}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#14120F]/75 via-transparent to-transparent" />
                      <span
                        className={`absolute inset-0 m-auto flex h-10 w-10 items-center justify-center border transition-colors ${
                          isSelected
                            ? 'border-[#C2A477] bg-[#C2A477] text-[#14120F]'
                            : 'border-[#F8F4EC]/50 bg-[#14120F]/65 text-[#F8F4EC] group-hover:border-[#C2A477] group-hover:bg-[#C2A477] group-hover:text-[#14120F]'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                      </span>
                      <span className="tabular-nums absolute bottom-2 end-2 text-[0.62rem] tracking-wider text-[#F8F4EC]/90">
                        {film.duration}
                      </span>
                    </div>

                    <div
                      className={`mt-2.5 flex items-baseline gap-1.5 px-0.5 text-[0.62rem] ${
                        isLight ? 'text-[#594630]' : 'text-[#C2A477]'
                      }`}
                    >
                      <span className="tabular-nums">{film.number}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`truncate ${
                          isLight ? 'text-[#594630]' : 'text-[#E8DCC8]/75'
                        }`}
                      >
                        {pick(film.shade)}
                      </span>
                    </div>
                    <p
                      className={`mt-0.5 line-clamp-2 px-0.5 font-display text-sm leading-snug ${
                        isLight ? 'text-[#14120F]' : 'text-[#F8F4EC]'
                      }`}
                    >
                      {pick(film.title)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <VideoModal
        item={fullscreenItem}
        onClose={() => setFullscreenItem(null)}
      />
    </section>
  );
}
