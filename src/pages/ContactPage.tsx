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
  const { whatsappConfig, siteContent } = useStore();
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

  const contact = siteContent.contactDetails;
  const activeWa = contact.whatsappNumber || whatsappConfig.contactNumber;

  return (
    <>
      <PageHero
        label={t('privateLabel')}
        title={t('privateTitle')}
        intro={t('privateBody')}
      />

      <section className="mx-auto grid max-w-6xl gap-14 px-6 pb-24 md:grid-cols-3 md:px-8">
        <Reveal>
          <p className="eyebrow text-[#594630]">WhatsApp Concierge</p>
          <a
            href={buildWhatsAppUrl(
              whatsappConfig.welcomeMessage,
              activeWa
            )}
            target="_blank"
            rel="noreferrer"
            className="mt-3 block font-display text-2xl text-[#14120F] transition-colors hover:text-[#C2A477]"
            dir="ltr"
          >
            {contact.whatsappDisplay || WHATSAPP_DISPLAY}
          </a>

          {contact.email && (
            <div className="mt-6">
              <p className="eyebrow text-[#594630]">Direct Email</p>
              <a
                href={`mailto:${contact.email}`}
                className="mt-2 block text-sm text-[#14120F] hover:text-[#C2A477]"
                dir="ltr"
              >
                {contact.email}
              </a>
            </div>
          )}

          <div className="hairline mt-8" />

          <p className="mt-6 text-sm leading-relaxed text-[#594630]">
            {pick(contact.studioHours)}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#594630]">
            {pick(contact.atelierLocation)}
          </p>

          <p className="mt-6 text-sm leading-relaxed text-[#594630]">
            {t('contactSupport')}
          </p>

          {(contact.instagramUrl || contact.tiktokUrl || contact.pinterestUrl) && (
            <div className="mt-6 flex flex-wrap gap-4 border-t border-[#E8DCC8] pt-5 text-xs uppercase tracking-widest text-[#594630]">
              {contact.instagramUrl && (
                <a href={contact.instagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#14120F]">
                  Instagram
                </a>
              )}
              {contact.tiktokUrl && (
                <a href={contact.tiktokUrl} target="_blank" rel="noreferrer" className="hover:text-[#14120F]">
                  TikTok
                </a>
              )}
              {contact.pinterestUrl && (
                <a href={contact.pinterestUrl} target="_blank" rel="noreferrer" className="hover:text-[#14120F]">
                  Pinterest
                </a>
              )}
            </div>
          )}

          <div className="mt-8 border-t border-[#E8DCC8] pt-6">
            <p className="eyebrow text-[#594630]">{t('international')}</p>
            <p className="mt-3 text-xs leading-relaxed text-[#594630]">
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
                    : 'border-[#E8DCC8] bg-transparent text-[#594630] hover:border-[#C2A477]'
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
                    : 'border-[#E8DCC8] bg-transparent text-[#594630] hover:border-[#C2A477]'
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
