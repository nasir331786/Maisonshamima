import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BESPOKE_IMAGE } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { PageHero, Reveal } from '../components/Motion';
import { EnquiryForm } from '../components/EnquiryForm';
import { MaisonPriveSection } from '../components/MaisonPriveSection';

const BESPOKE_OPTIONS = [
  { label: 'Everyday Coat Abayas', garment: 'Custom Everyday Abaya', occasion: 'Daily / Workwear' },
  { label: 'Signature Hand-Beaded Abayas', garment: 'Hand-Beaded Abaya', occasion: 'Evening / Reception' },
  { label: 'Crystal Lace & Occasion Abayas', garment: 'Occasion Abaya Set', occasion: 'Eid & Celebration' },
  {
    label: 'Bridal Couture Abayas',
    garment: 'Bridal Abaya Set',
    occasion: 'Nikkah / Walimah',
  },
  {
    label: 'Private Abaya Consultation',
    garment: 'Private Abaya Consultation',
    occasion: 'Bespoke Commission',
  },
];

export function BespokePage() {
  const { t } = useLang();
  const [searchParams] = useSearchParams();
  const initialGarment = searchParams.get('garment') ?? '';
  const initialOccasion = searchParams.get('occasion') ?? '';

  const [selectedService, setSelectedService] = useState(
    initialGarment || 'Custom Abaya'
  );
  const [selectedOccasion, setSelectedOccasion] = useState(
    initialOccasion || 'Everyday / Evening'
  );

  return (
    <>
      <PageHero
        label={t('bespokeLabel')}
        title={t('bespokeTitle')}
        intro={t('bespokeBody')}
        image={BESPOKE_IMAGE}
        arabicWord="خِيَاطَة"
      />

      <section className="mx-auto max-w-4xl px-6 py-20 md:py-24">
        <Reveal>
          <p className="eyebrow text-center text-[#594630]">{t('bespokeCta')}</p>
          <div className="hairline mx-auto mt-5 mb-10" />

          {/* Interactive Bespoke Service Buttons */}
          <div className="mb-12 flex flex-wrap justify-center gap-3">
            {BESPOKE_OPTIONS.map((opt) => {
              const active = selectedService === opt.garment;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setSelectedService(opt.garment);
                    setSelectedOccasion(opt.occasion);
                  }}
                  className={`border px-4 py-2.5 text-xs tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                    active
                      ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                      : 'border-[#E8DCC8] bg-[#F8F4EC] text-[#29211C] hover:border-[#C2A477]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="border border-[#E8DCC8] bg-[#F8F4EC] p-8 md:p-12">
            <EnquiryForm
              key={`${selectedService}-${selectedOccasion}`}
              kind="bespoke"
              defaultGarment={selectedService}
              defaultOccasion={selectedOccasion}
            />
          </div>
        </Reveal>
      </section>

      <MaisonPriveSection />
    </>
  );
}
