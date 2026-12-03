import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Play } from 'lucide-react';
import { type ShowcaseVideoItem } from '../data/videoLibrary';
import { useStore } from '../context/StoreContext';
import { useLang } from '../context/LanguageContext';
import { Reveal, SectionHeading } from './Motion';
import { VideoModal } from './VideoModal';

export function WorldOfMaisonSection({
  id = 'world-of-maison',
}: {
  id?: string;
}) {
  const { videoConfig, trackEvent } = useStore();
  const { t, pick } = useLang();
  const [activeVideo, setActiveVideo] = useState<ShowcaseVideoItem | null>(null);

  const openChapter = (item: ShowcaseVideoItem) => {
    setActiveVideo(item);
    trackEvent('video_view', {
      source: 'world-of-maison',
      filmId: item.id,
      title: item.title.en,
    });
  };

  const enabledChapters = useMemo(
    () =>
      [...videoConfig.items]
        .filter((item) => item.enabled)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [videoConfig.items]
  );

  if (enabledChapters.length === 0) return null;

  return (
    <section
      id={id}
      className="bg-[#14120F] py-20 text-[#F8F4EC] md:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <Reveal>
          <SectionHeading
            label={t('worldOfMaisonLabel')}
            title={t('worldOfMaisonTitle')}
            light
          />
          <p className="mx-auto mt-5 max-w-2xl text-center text-sm leading-relaxed text-[#E8DCC8]/85">
            {t('worldOfMaisonIntro')}
          </p>
        </Reveal>

        <div className="mt-14 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {enabledChapters.map((item, idx) => (
            <Reveal
              key={item.id}
              delay={idx * 80}
              className="group flex flex-col border border-[#C2A477]/25 bg-[#1B1814] transition-colors duration-300 hover:border-[#C2A477]"
            >
              <button
                type="button"
                onClick={() => openChapter(item)}
                aria-label={`${t('watchChapter')}: ${pick(item.title)}`}
                className="relative aspect-[4/5] w-full overflow-hidden bg-[#0D0B09] text-start cursor-pointer"
              >
                <img
                  src={item.posterUrl}
                  alt={pick(item.title)}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#14120F] via-[#14120F]/30 to-[#14120F]/20" />

                <div className="absolute inset-x-4 top-4 flex items-center justify-between text-[0.64rem] tracking-[0.22em] uppercase">
                  <span className="tabular-nums text-[#C2A477]">{item.number}</span>
                  <span className="tabular-nums text-[#E8DCC8]/85">
                    {item.isPlaceholder ? t('videoPlaceholderTag') : item.duration}
                  </span>
                </div>

                <span
                  aria-hidden="true"
                  className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center border border-[#C2A477]/75 bg-[#14120F]/55 text-[#F8F4EC] backdrop-blur-xs transition-all duration-300 group-hover:border-[#C2A477] group-hover:bg-[#C2A477] group-hover:text-[#14120F]"
                >
                  <Play className="h-4 w-4 fill-current" />
                </span>

                <div className="absolute inset-x-5 bottom-5">
                  <p className="eyebrow text-[0.58rem] text-[#C2A477]">
                    {pick(item.subtitle)}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl leading-snug text-[#F8F4EC]">
                    {pick(item.title)}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#E8DCC8]/80">
                    {pick(item.description)}
                  </p>
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 border-t border-[#C2A477]/20 px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => openChapter(item)}
                  className="eyebrow text-[0.6rem] text-[#C2A477] transition-colors hover:text-[#F8F4EC] cursor-pointer"
                >
                  {t('watchChapter')}
                </button>
                <Link
                  to={item.collectionLink}
                  onClick={() =>
                    trackEvent('collection_click', {
                      source: 'world-of-maison',
                      target: item.collectionLink,
                      filmId: item.id,
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs text-[#E8DCC8]/85 transition-colors hover:text-[#C2A477]"
                >
                  <span>{pick(item.collectionLabel)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <VideoModal item={activeVideo} onClose={() => setActiveVideo(null)} />
    </section>
  );
}
