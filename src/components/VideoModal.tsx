import React, { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type { ShowcaseVideoItem } from '../data/videoLibrary';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

interface VideoModalProps {
  item: ShowcaseVideoItem | null;
  onClose: () => void;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const whole = Math.floor(sec);
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export function VideoModal({ item, onClose }: VideoModalProps) {
  const { t, pick } = useLang();
  const { trackEvent } = useStore();
  const titleId = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedTrackedRef = useRef<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(0.75);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    if (!item) return;
    completedTrackedRef.current = null;
    setPlaying(false);
    setMuted(true);
    setCurrentTime(0);
    setDuration(0);
    setIsLandscape(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [item, onClose]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !item || item.isPlaceholder || !item.videoUrl) return;
    el.muted = muted;
    el.volume = volume;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setPlaying(false);
      });
    }
  }, [item]);

  if (!item) return null;

  const hasVideoSource = Boolean(!item.isPlaceholder && item.videoUrl);
  const isWebmPrimary = item.videoUrl.toLowerCase().endsWith('.webm');

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (el) {
      el.muted = nextMuted;
      if (!nextMuted && el.volume === 0) {
        el.volume = 0.7;
        setVolume(0.7);
      }
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    setVolume(next);
    const nextMuted = next === 0;
    setMuted(nextMuted);
    const el = videoRef.current;
    if (el) {
      el.volume = next;
      el.muted = nextMuted;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/92 p-4 backdrop-blur-xs sm:p-6"
    >
      <div
        className={`relative flex max-h-[94vh] w-full flex-col overflow-hidden border border-[#C2A477]/45 bg-[#14120F] text-[#F8F4EC] shadow-2xl ${
          isLandscape || !hasVideoSource ? 'max-w-4xl' : 'max-w-2xl'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#C2A477]/20 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="eyebrow text-[0.6rem] text-[#C2A477]">
              {item.number} · {pick(item.subtitle)}
            </p>
            <h3
              id={titleId}
              className="mt-1 font-display text-2xl leading-tight text-[#F8F4EC] sm:text-3xl"
            >
              {pick(item.title)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#C2A477]/35 text-[#E8DCC8] transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Video Frame */}
        <div className="overflow-y-auto px-5 pt-4 pb-5 sm:px-6">
          {hasVideoSource ? (
            <div className="bg-[#0D0B09]">
              <div
                className={`relative mx-auto overflow-hidden bg-[#0D0B09] ${
                  isLandscape
                    ? 'aspect-video w-full'
                    : 'aspect-[9/16] max-h-[62vh] w-auto max-w-full'
                }`}
              >
                <video
                  ref={videoRef}
                  key={item.videoUrl}
                  poster={item.posterUrl}
                  playsInline
                  muted={muted}
                  loop
                  preload="metadata"
                  aria-label={pick(item.title)}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    setCurrentTime(v.currentTime);
                    if (
                      v.duration > 0 &&
                      v.currentTime / v.duration >= 0.85 &&
                      completedTrackedRef.current !== item.id
                    ) {
                      completedTrackedRef.current = item.id;
                      trackEvent('video_complete', {
                        source: 'video-modal',
                        filmId: item.id,
                        title: item.title.en,
                      });
                    }
                  }}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setDuration(v.duration || 0);
                    if (v.videoWidth > 0 && v.videoHeight > 0) {
                      setIsLandscape(v.videoWidth > v.videoHeight);
                    }
                  }}
                  onClick={togglePlay}
                  className="h-full w-full cursor-pointer object-contain"
                >
                  {item.webmUrl && <source src={item.webmUrl} type="video/webm" />}
                  <source
                    src={item.videoUrl}
                    type={isWebmPrimary ? 'video/webm' : 'video/mp4'}
                  />
                </video>
              </div>

              {/* Accessible Custom Control Strip */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#C2A477]/20 pt-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? t('pauseVideo') : t('playVideo')}
                    className="flex h-9 items-center gap-2 border border-[#C2A477]/45 px-3 text-[0.65rem] tracking-[0.18em] uppercase text-[#F8F4EC] transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
                  >
                    {playing ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>{t('pauseVideo')}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t('playVideo')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? t('unmuteAudio') : t('muteAudio')}
                    className="flex h-9 w-9 items-center justify-center border border-[#C2A477]/35 text-[#E8DCC8] transition-colors hover:border-[#C2A477] hover:text-[#C2A477] cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>

                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={muted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label={t('volumeLabel')}
                    className="h-1 w-20 cursor-pointer accent-[#C2A477]"
                  />
                </div>

                <span className="tabular-nums text-xs text-[#E8DCC8]/75">
                  {formatSeconds(currentTime)} /{' '}
                  {duration > 0 ? formatSeconds(duration) : item.duration}
                </span>
              </div>
            </div>
          ) : (
            <div className="border border-[#C2A477]/35 bg-[#1B1814] p-6 text-center">
              {item.posterUrl && (
                <div className="mx-auto mb-5 aspect-[16/9] max-w-xl overflow-hidden bg-[#0D0B09]">
                  <img
                    src={item.posterUrl}
                    alt={pick(item.title)}
                    className="h-full w-full object-cover opacity-75"
                  />
                </div>
              )}
              <p className="eyebrow text-[0.62rem] text-[#C2A477]">
                {t('videoPlaceholderTag')}
              </p>
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#E8DCC8]/85">
                {t('videoPlaceholderNotice')}
              </p>
            </div>
          )}

          {/* Description, Caption & Collection CTA */}
          <div className="mt-4 flex flex-col justify-between gap-4 border-t border-[#C2A477]/20 pt-4 sm:flex-row sm:items-end">
            <div className="space-y-1.5">
              <p className="text-xs leading-relaxed text-[#E8DCC8]/90">
                {pick(item.description)}
              </p>
              {item.captionText && (
                <p className="text-[0.72rem] leading-relaxed text-[#C2A477]/85 italic rtl:not-italic">
                  {item.captionText}
                </p>
              )}
            </div>

            <Link
              to={item.collectionLink}
              onClick={() => {
                trackEvent('collection_click', {
                  source: 'video-modal',
                  target: item.collectionLink,
                  filmId: item.id,
                });
                onClose();
              }}
              className="eyebrow inline-flex shrink-0 items-center justify-center border border-[#C2A477] bg-[#C2A477] px-5 py-3 text-[0.65rem] text-[#14120F] transition-colors hover:bg-[#F8F4EC]"
            >
              {pick(item.collectionLabel)}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
