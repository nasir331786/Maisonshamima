import React, { useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLang } from '../context/LanguageContext';
import { Reveal, SectionHeading } from './Motion';

const CHAPTER_MARKERS = [
  { key: 'craftFilmChapter1' as const, seconds: 0 },
  { key: 'craftFilmChapter2' as const, seconds: 4 },
  { key: 'craftFilmChapter3' as const, seconds: 8 },
  { key: 'craftFilmChapter4' as const, seconds: 12 },
];

export function CraftsmanshipFilmSection() {
  const { videoConfig } = useStore();
  const { t, pick } = useLang();
  const { craftsmanship } = videoConfig;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [activeMarker, setActiveMarker] = useState<number>(0);

  if (!craftsmanship.enabled) return null;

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
    const next = !muted;
    setMuted(next);
    if (el) el.muted = next;
  };

  const seekChapter = (seconds: number, idx: number) => {
    setActiveMarker(idx);
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = seconds;
    el.play().catch(() => {});
  };

  const isWebmPrimary = craftsmanship.videoUrl.toLowerCase().endsWith('.webm');

  return (
    <section className="border-t border-[#C2A477]/30 bg-[#14120F] py-20 text-[#F8F4EC] md:py-24">
      <div className="mx-auto max-w-6xl px-6 md:px-8">
        <Reveal>
          <SectionHeading
            label={t('craftFilmLabel')}
            title={pick(craftsmanship.title)}
            light
          />
          <p className="mx-auto mt-5 max-w-2xl text-center text-sm leading-relaxed text-[#E8DCC8]/85">
            {pick(craftsmanship.description)}
          </p>
        </Reveal>

        <div className="mt-12 grid items-start gap-8 lg:grid-cols-12">
          {/* Widescreen Film Frame */}
          <div className="lg:col-span-8">
            <div className="border border-[#C2A477]/40 bg-[#0D0B09] p-3">
              <div className="relative aspect-video w-full overflow-hidden bg-[#14120F]">
                <video
                  ref={videoRef}
                  key={craftsmanship.videoUrl}
                  poster={craftsmanship.posterUrl}
                  playsInline
                  muted={muted}
                  controls
                  preload="none"
                  aria-label={pick(craftsmanship.title)}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onTimeUpdate={(e) => {
                    const sec = e.currentTarget.currentTime;
                    if (sec >= 11.5) setActiveMarker(3);
                    else if (sec >= 7.5) setActiveMarker(2);
                    else if (sec >= 3.5) setActiveMarker(1);
                    else setActiveMarker(0);
                  }}
                  className="h-full w-full object-cover"
                >
                  {craftsmanship.webmUrl && (
                    <source src={craftsmanship.webmUrl} type="video/webm" />
                  )}
                  <source
                    src={craftsmanship.videoUrl}
                    type={isWebmPrimary ? 'video/webm' : 'video/mp4'}
                  />
                </video>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#C2A477]/20 px-1 pt-3">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="flex h-9 items-center gap-2 border border-[#C2A477]/45 px-3.5 text-[0.65rem] tracking-[0.18em] uppercase text-[#F8F4EC] transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] hover:text-[#14120F] cursor-pointer"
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
                    className="flex h-9 items-center gap-2 border border-[#C2A477]/35 px-3 text-[0.65rem] tracking-[0.16em] uppercase text-[#E8DCC8] transition-colors hover:border-[#C2A477] hover:text-[#C2A477] cursor-pointer"
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{muted ? t('unmuteAudio') : t('muteAudio')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Macro Study Index + Accessible Captions */}
          <div className="space-y-6 lg:col-span-4">
            <div className="border border-[#C2A477]/25 bg-[#1B1814] p-6">
              <p className="eyebrow text-[0.6rem] text-[#C2A477]">
                {t('craftFilmLabel')}
              </p>
              <div className="mt-4 divide-y divide-[#C2A477]/15">
                {CHAPTER_MARKERS.map((marker, idx) => {
                  const isActive = activeMarker === idx;
                  return (
                    <button
                      key={marker.key}
                      type="button"
                      onClick={() => seekChapter(marker.seconds, idx)}
                      className={`flex w-full items-center justify-between py-3 text-start text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[#C2A477]'
                          : 'text-[#E8DCC8]/85 hover:text-[#F8F4EC]'
                      }`}
                    >
                      <span>{t(marker.key)}</span>
                      <span className="tabular-nums text-[0.68rem] text-[#C2A477]/80">
                        0:{marker.seconds < 10 ? `0${marker.seconds}` : marker.seconds}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border border-[#C2A477]/25 bg-[#1B1814] p-6">
              <p className="text-xs leading-relaxed text-[#E8DCC8]/85">
                {t('craftFilmSubtitle')}
              </p>
              {craftsmanship.captionText && (
                <p className="mt-4 border-t border-[#C2A477]/20 pt-4 text-xs leading-relaxed text-[#C2A477]/85 italic rtl:not-italic">
                  {craftsmanship.captionText}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
