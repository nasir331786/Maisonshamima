import React from 'react';
import { Link } from 'react-router-dom';
import { buildWhatsAppUrl } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { BrandWordmark } from './BrandWordmark';
import { LuxButton, luxButtonClass, Reveal, SectionHeading } from './Motion';

const PRIVE_SERVICES = [
  {
    number: '01',
    title: {
      en: 'Personalised Couture Enquiries',
      ar: 'استفسارات الأزياء الخاصّة',
    },
    description: {
      en: 'Direct one-to-one assistance on garment availability, fabrication weights, and shade variations prior to commissioning.',
      ar: 'مرافقةٌ مباشرة ومخصّصة للاستفسار عن توفّر القطع وأنواع الأقمشة وتدرّجات الألوان قبل تأكيد الطلب.',
    },
    to: '/contact',
  },
  {
    number: '02',
    title: {
      en: 'Private Styling Assistance',
      ar: 'تنسيق الإطلالات الخاص',
    },
    description: {
      en: 'Curated guidance to pair abayas, inner silk under-abayas and coordinated hijabs for travel, evening gatherings and formal invitations.',
      ar: 'توجيهٌ مدروس لتنسيق العبايات والبطانات الحريرية الداخلية والحجابات المتناغمة للسفر والسهرات والمناسبات الرسميّة.',
    },
    to: '/shop',
  },
  {
    number: '03',
    title: {
      en: 'Bespoke Design Consultation',
      ar: 'استشارة التفصيل الخاص',
    },
    description: {
      en: 'Custom proportions, length adjustments, sleeve drapery, and considered crystal placements tailored around your abaya.',
      ar: 'تعديل المقاسات والأطوال وانسيابية الأكمام ومواضع الكريستال بما يناسب قوامكِ وذوقكِ.',
    },
    to: '/bespoke',
  },
  {
    number: '04',
    title: {
      en: 'Bridal & Celebration Abayas',
      ar: 'عبايات الزفاف والمناسبات الخاصّة',
    },
    description: {
      en: 'Dedicated abaya preparation for nikkah, walimah, Eid celebrations and private family milestones worldwide.',
      ar: 'إعدادٌ مخصّص لعبايات النكاح والوليمة والأعياد والمناسبات العائلية في مختلف أنحاء العالم.',
    },
    to: '/bespoke?occasion=Nikkah%20%2F%20Walimah',
  },
  {
    number: '05',
    title: {
      en: 'Private Client Account & Saved Edit',
      ar: 'حساب العميلة وقائمة الإبداعات المحفوظة',
    },
    description: {
      en: 'Save your curated shortlist, track session enquiries, and manage your preferred shipping destination and language.',
      ar: 'احفظي قطعكِ المختارة وتابعي استفساراتكِ وأديري عنوان الشحن ولغتكِ المفضّلة بكل سهولة.',
    },
    to: '/account',
  },
  {
    number: '06',
    title: {
      en: 'Personal Customer Support',
      ar: 'دعمٌ شخصي مباشر',
    },
    description: {
      en: 'Attentive care from initial enquiry through international courier dispatch, returns guidance, and garment longevity.',
      ar: 'متابعةٌ دقيقة من لحظة الاستفسار وحتى الشحن الدولي وتوجيهات العناية والحفاظ على القطعة.',
    },
    externalHref: true,
  },
];

export function MaisonPriveSection() {
  const { t, pick } = useLang();
  const { whatsappConfig } = useStore();

  return (
    <section className="relative overflow-hidden border-b border-[#C2A477]/20 bg-[#14120F] py-16 text-[#F8F4EC] md:py-20">
      <div className="mx-auto max-w-7xl px-6 md:px-8">
        <Reveal>
          <div className="flex flex-col items-center text-center">
            <BrandWordmark variant="crest" tone="light" showDescriptor className="mb-8" />
            <SectionHeading
              label={t('priveEyebrow')}
              title={t('priveTitle')}
              light
            />
            <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-[#E8DCC8]/85 md:text-base">
              {t('priveIntro')}
            </p>
          </div>
        </Reveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PRIVE_SERVICES.map((service, idx) => {
            const cardInner = (
              <div className="group flex h-full flex-col justify-between border border-[#C2A477]/25 bg-[#29211C]/45 p-8 transition-colors duration-300 hover:border-[#C2A477]/75 hover:bg-[#29211C]/80">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="tabular-nums eyebrow text-[#C2A477]">
                      {service.number}
                    </span>
                    <span className="h-px w-8 bg-[#C2A477]/40 transition-all duration-500 group-hover:w-12 group-hover:bg-[#C2A477]" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl text-[#F8F4EC] transition-colors group-hover:text-[#C2A477]">
                    {pick(service.title)}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#E8DCC8]/75">
                    {pick(service.description)}
                  </p>
                </div>
                <span className="eyebrow mt-7 inline-flex items-center gap-2 text-[0.62rem] text-[#C2A477]">
                  {t('discover')}
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  >
                    →
                  </span>
                </span>
              </div>
            );

            return (
              <Reveal key={service.number} delay={idx * 75}>
                {service.externalHref ? (
                  <a
                    href={buildWhatsAppUrl(
                      'Hello Maison Shamima, I would like to speak with the Maison Privé Client Concierge.',
                      whatsappConfig.contactNumber
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="block h-full"
                  >
                    {cardInner}
                  </a>
                ) : (
                  <Link to={service.to ?? '/contact'} className="block h-full">
                    {cardInner}
                  </Link>
                )}
              </Reveal>
            );
          })}
        </div>

        {/* YOUR PERSONAL COUTURE EXPERIENCE Spotlight */}
        <Reveal delay={160}>
          <div className="mt-16 border border-[#C2A477]/35 bg-[#29211C]/55 px-6 py-12 text-center md:px-14 md:py-16">
            <p className="eyebrow text-[#C2A477]">MAISON PRIVÉ</p>
            <h3 className="mt-3 font-display text-3xl text-[#F8F4EC] sm:text-4xl">
              {t('personalCoutureTitle')}
            </h3>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#E8DCC8]/85 md:text-base">
              {t('personalCoutureBody')}
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <LuxButton to="/contact?occasion=Private%20Consultation" variant="light">
                {t('requestPrivateConsultation')}
              </LuxButton>
              <a
                href={buildWhatsAppUrl(
                  'Hello Maison Shamima, I would like to request a Private Consultation.',
                  whatsappConfig.contactNumber
                )}
                target="_blank"
                rel="noreferrer"
                className={luxButtonClass('ghost-light')}
              >
                {t('priveCtaPrimary')}
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
