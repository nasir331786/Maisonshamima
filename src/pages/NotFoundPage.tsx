import React from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../context/LanguageContext';
import { BrandWordmark } from '../components/BrandWordmark';
import { LuxButton } from '../components/Motion';

export function NotFoundPage() {
  const { t } = useLang();

  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-6 py-24 text-center md:py-32">
      <BrandWordmark variant="crest" tone="dark" className="mb-8" />
      <p className="eyebrow text-[#594630]">{t('notFoundEyebrow')}</p>
      <h1 className="mt-4 font-display text-4xl leading-tight text-[#14120F] sm:text-5xl">
        {t('notFoundTitle')}
      </h1>
      <div className="hairline mx-auto my-6" />
      <p className="max-w-lg text-sm leading-relaxed text-[#594630] md:text-base">
        {t('notFoundBody')}
      </p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <LuxButton to="/shop" variant="dark">
          {t('ctaDiscover')}
        </LuxButton>
        <LuxButton to="/bespoke" variant="outline">
          {t('ctaBespoke')}
        </LuxButton>
        <Link
          to="/"
          className="eyebrow border-b border-[#594630] pb-1 text-[0.65rem] text-[#14120F] transition-colors hover:border-[#C2A477] hover:text-[#594630]"
        >
          {t('navHome')}
        </Link>
      </div>
    </section>
  );
}
