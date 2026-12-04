import React from 'react';
import {
  JOURNAL_STORIES,
  STORY_ATELIER_IMAGE,
  STORY_DETAIL_IMAGE,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from '../components/BrandWordmark';
import { LuxButton, PageHero, Reveal, SectionHeading, SilkCurtainReveal } from '../components/Motion';

export function OurStoryPage() {
  const { t, pick } = useLang();
  const { siteContent } = useStore();
  const story = siteContent.storyContent;

  return (
    <>
      <PageHero
        label={t('navStory')}
        title={pick(story.headline) || t('philosophyTitle')}
        image={STORY_ATELIER_IMAGE}
        arabicWord="شَمِيمَة"
      />

      {/* Brand Story */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center md:py-28">
        <Reveal>
          <p className="eyebrow text-[#594630]">{pick(story.eyebrow) || t('philosophyLabel')}</p>
          <p className="mt-7 font-display text-2xl leading-relaxed text-[#14120F] md:text-3xl">
            {pick(story.intro) || t('philosophy1')}
          </p>
          <p className="mt-7 text-sm leading-relaxed text-[#594630] md:text-base">
            {pick(story.paragraphOne) || t('philosophy2')}
          </p>
          <p className="mt-5 text-sm leading-relaxed text-[#594630] md:text-base">
            {pick(story.paragraphTwo)}
          </p>
          <p className="mt-5 font-display text-xl italic text-[#29211C] rtl:not-italic">
            {pick(story.quote) || t('philosophy3')}
          </p>
          <p className="eyebrow mt-8 text-[#C2A477]">
            MAISON SHAMIMA — {pick(siteContent.footerContent.tagline) || t('footerTag')}
          </p>
        </Reveal>
      </section>

      {/* Our Approach */}
      <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 md:grid-cols-2 md:px-8 md:pb-28">
        <Reveal>
          <SilkCurtainReveal>
            <LuxuryImage
              src={STORY_DETAIL_IMAGE}
              alt="Hand-beaded couture detail"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
            />
          </SilkCurtainReveal>
        </Reveal>
        <Reveal delay={120}>
          <p className="eyebrow text-[#594630]">{t('approachLabel')}</p>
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
        </Reveal>
      </section>

      {/* The Journal Chapters */}
      <section className="bg-[#E8DCC8]/40 py-20 md:py-28">
        <div className="mx-auto max-w-5xl px-6 md:px-8">
          <Reveal>
            <SectionHeading label={t('journalLabel')} title={t('journalTitle')} />
          </Reveal>
          <div className="mt-14 space-y-16">
            {JOURNAL_STORIES.map((story) => (
              <article
                key={story.slug}
                id={story.slug}
                className="grid items-center gap-8 border-t border-[#D4D0C8] pt-12 md:grid-cols-12"
              >
                <div className="md:col-span-5">
                  <SilkCurtainReveal>
                    <LuxuryImage
                      src={story.image}
                      alt={pick(story.title)}
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover"
                    />
                  </SilkCurtainReveal>
                </div>
                <div className="md:col-span-7">
                  <p className="eyebrow text-[#594630]">{pick(story.category)}</p>
                  <h3 className="mt-3 font-display text-3xl text-[#14120F]">
                    {pick(story.title)}
                  </h3>
                  <div className="hairline my-5" />
                  <div className="space-y-4 text-sm leading-relaxed text-[#594630] md:text-base">
                    {story.body.map((para, i) => (
                      <p key={i}>{pick(para)}</p>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Vision Band */}
      <section className="bg-[#14120F] py-24 text-center text-[#F8F4EC]">
        <Reveal className="mx-auto max-w-3xl px-6">
          <p className="eyebrow text-[#C2A477]">{t('visionLabel')}</p>
          <p className="mt-7 font-display text-3xl leading-relaxed md:text-4xl">
            {t('visionBody')}
          </p>
          <div className="mt-10">
            <LuxButton to="/shop" variant="light">
              {t('ctaDiscover')}
            </LuxButton>
          </div>
        </Reveal>
      </section>
    </>
  );
}
