import React from 'react';
import {
  CRAFTSMANSHIP_GALLERY,
  CRAFTSMANSHIP_MAIN_IMAGE,
  CRAFTSMANSHIP_PILLARS,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { LuxuryImage } from '../components/BrandWordmark';
import { AtelierMotionSection } from '../components/AtelierMotionSection';
import { CraftsmanshipFilmSection } from '../components/CraftsmanshipFilmSection';
import { LuxButton, PageHero, Reveal, SilkCurtainReveal } from '../components/Motion';

export function CraftsmanshipPage() {
  const { t, pick } = useLang();

  return (
    <>
      <PageHero
        label={t('makersHand')}
        title={t('craftTitle')}
        intro={t('craftBody1')}
        image={CRAFTSMANSHIP_MAIN_IMAGE}
      />

      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <Reveal>
          <p className="font-display text-2xl leading-relaxed text-[#14120F] md:text-3xl">
            {t('craftBody2')}
          </p>
        </Reveal>
      </section>

      {/* 5 Editorial Craftsmanship Pillars + Lazy 3D Architectural Study */}
      <section className="mx-auto max-w-6xl px-6 pb-20 md:px-8">
        <div className="grid gap-8 border-t border-[#E8DCC8] pt-14 md:grid-cols-2 lg:grid-cols-3">
          {CRAFTSMANSHIP_PILLARS.map((pillar, idx) => (
            <Reveal
              key={pillar.number}
              delay={idx * 80}
              className="border border-[#E8DCC8] bg-[#F8F4EC] p-8 transition-colors duration-300 hover:border-[#C2A477]"
            >
              <p className="eyebrow text-[#594630]">{pillar.number}</p>
              <h2 className="mt-3 font-display text-2xl text-[#14120F]">
                {pick(pillar.title)}
              </h2>
              <div className="hairline my-4" />
              <p className="text-sm leading-relaxed text-[#594630]">
                {pick(pillar.description)}
              </p>
            </Reveal>
          ))}

          {/* 6th Balanced Editorial Craftsmanship Pillar */}
          <Reveal
            delay={400}
            className="border border-[#E8DCC8] bg-[#E8DCC8]/35 p-8 transition-colors duration-300 hover:border-[#C2A477]"
          >
            <p className="eyebrow text-[#594630]">06</p>
            <h2 className="mt-3 font-display text-2xl text-[#14120F]">
              {t('craftBespokeFinishTitle')}
            </h2>
            <div className="hairline my-4" />
            <p className="text-sm leading-relaxed text-[#594630]">
              {t('craftBespokeFinishBody')}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Craftsmanship Detail Film Study */}
      <CraftsmanshipFilmSection />

      {/* Existing Craftsmanship Photography */}
      <section className="mx-auto grid max-w-7xl gap-6 px-6 py-20 md:grid-cols-3 md:px-8">
        {CRAFTSMANSHIP_GALLERY.map((img, idx) => (
          <Reveal
            key={img}
            delay={idx * 120}
            className={idx === 1 ? 'md:mt-16' : ''}
          >
            <SilkCurtainReveal>
              <LuxuryImage
                src={img}
                alt={`Maison Shamima embellishment detail ${idx + 1}`}
                loading="lazy"
                className="aspect-[3/4] w-full object-cover"
              />
            </SilkCurtainReveal>
          </Reveal>
        ))}
      </section>

      <AtelierMotionSection />

      <section className="pt-20 pb-24 text-center">
        <LuxButton to="/bespoke" variant="outline">
          {t('ctaBespoke')}
        </LuxButton>
      </section>
    </>
  );
}
