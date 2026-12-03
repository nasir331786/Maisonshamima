import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  buildWhatsAppUrl,
  INTERNATIONAL_REGIONS,
  WHATSAPP_DISPLAY,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { PageHero, Reveal } from '../components/Motion';
import { EnquiryForm } from '../components/EnquiryForm';
import { MaisonPriveSection } from '../components/MaisonPriveSection';

export function ContactPage() {
  const { t, pick } = useLang();
  const { whatsappConfig } = useStore();
  const [searchParams] = useSearchParams();
  const initialKind =
    searchParams.get('kind') === 'wholesale' ? 'wholesale' : 'contact';
  const initialOccasion = searchParams.get('occasion') ?? '';

  const [enquiryKind, setEnquiryKind] = useState<'contact' | 'wholesale'>(initialKind);

  useEffect(() => {
    setEnquiryKind(
      searchParams.get('kind') === 'wholesale' ? 'wholesale' : 'contact'
    );
  }, [searchParams]);

  return (
    <>
      <PageHero
        label={t('privateLabel')}
        title={t('privateTitle')}
        intro={t('privateBody')}
      />

      <section className="mx-auto grid max-w-6xl gap-14 px-6 pb-24 md:grid-cols-3 md:px-8">
        <Reveal>
          <p className="eyebrow text-[#806747]">WhatsApp</p>
          <a
            href={buildWhatsAppUrl(
              whatsappConfig.welcomeMessage,
              whatsappConfig.contactNumber
            )}
            target="_blank"
            rel="noreferrer"
            className="mt-3 block font-display text-2xl text-[#14120F] transition-colors hover:text-[#C2A477]"
            dir="ltr"
          >
            {WHATSAPP_DISPLAY}
          </a>

          <div className="hairline mt-8" />

          <p className="mt-8 text-sm leading-relaxed text-[#806747]">
            {t('contactSupport')}
          </p>

          <div className="mt-8 border-t border-[#E8DCC8] pt-6">
            <p className="eyebrow text-[#806747]">{t('international')}</p>
            <p className="mt-3 text-xs leading-relaxed text-[#806747]">
              {INTERNATIONAL_REGIONS.map((r) => pick(r.name)).join(' · ')}
            </p>
          </div>
        </Reveal>

        <Reveal className="md:col-span-2" delay={120}>
          <div className="border border-[#E8DCC8] bg-[#F8F4EC] p-8 md:p-10">
            <div className="mb-8 flex flex-wrap gap-3 border-b border-[#E8DCC8] pb-5">
              <button
                type="button"
                onClick={() => setEnquiryKind('contact')}
                className={`eyebrow border px-4 py-2 text-[0.6rem] transition-colors cursor-pointer ${
                  enquiryKind === 'contact'
                    ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                    : 'border-[#E8DCC8] bg-transparent text-[#806747] hover:border-[#C2A477]'
                }`}
              >
                {t('privateCta')}
              </button>
              <button
                type="button"
                onClick={() => setEnquiryKind('wholesale')}
                className={`eyebrow border px-4 py-2 text-[0.6rem] transition-colors cursor-pointer ${
                  enquiryKind === 'wholesale'
                    ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                    : 'border-[#E8DCC8] bg-transparent text-[#806747] hover:border-[#C2A477]'
                }`}
              >
                {t('wholesaleEnquiry')}
              </button>
            </div>

            <EnquiryForm
              key={`${enquiryKind}-${initialOccasion}`}
              kind={enquiryKind}
              defaultOccasion={initialOccasion}
            />
          </div>
        </Reveal>
      </section>

      <MaisonPriveSection />
    </>
  );
}
