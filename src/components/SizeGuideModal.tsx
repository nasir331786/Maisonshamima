import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { luxButtonClass } from './Motion';

interface SizeRow {
  size: string;
  us: string;
  uk: string;
  bustCm: string;
  waistCm: string;
  hipCm: string;
  lengthCm: string;
  bustIn: string;
  waistIn: string;
  hipIn: string;
  lengthIn: string;
}

const REFERENCE_SIZES: SizeRow[] = [
  {
    size: 'XS / 52',
    us: '2',
    uk: '6',
    bustCm: '82–86',
    waistCm: '64–68',
    hipCm: '90–94',
    lengthCm: '132–135',
    bustIn: '32–34',
    waistIn: '25–27',
    hipIn: '35–37',
    lengthIn: '52–53',
  },
  {
    size: 'S / 54',
    us: '4–6',
    uk: '8–10',
    bustCm: '87–91',
    waistCm: '69–73',
    hipCm: '95–99',
    lengthCm: '136–138',
    bustIn: '34–36',
    waistIn: '27–29',
    hipIn: '37–39',
    lengthIn: '53.5–54.5',
  },
  {
    size: 'M / 56',
    us: '8–10',
    uk: '12–14',
    bustCm: '92–97',
    waistCm: '74–79',
    hipCm: '100–105',
    lengthCm: '139–142',
    bustIn: '36–38',
    waistIn: '29–31',
    hipIn: '39.5–41.5',
    lengthIn: '54.5–56',
  },
  {
    size: 'L / 58',
    us: '12–14',
    uk: '16–18',
    bustCm: '98–104',
    waistCm: '80–86',
    hipCm: '106–112',
    lengthCm: '142–146',
    bustIn: '38.5–41',
    waistIn: '31.5–34',
    hipIn: '41.5–44',
    lengthIn: '56–57.5',
  },
  {
    size: 'XL / 60',
    us: '16',
    uk: '20',
    bustCm: '105–112',
    waistCm: '87–94',
    hipCm: '113–120',
    lengthCm: '146–150',
    bustIn: '41.5–44',
    waistIn: '34.5–37',
    hipIn: '44.5–47',
    lengthIn: '57.5–59',
  },
];

export function SizeGuideModal({
  open,
  onClose,
  productName,
  onSelectSize,
}: {
  open: boolean;
  onClose: () => void;
  productName: string;
  onSelectSize?: (sizeCode: string) => void;
}) {
  const { t } = useLang();
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const whatsAppFitHref = buildWhatsAppUrl(
    `Hello Maison Shamima, I would appreciate personal fit guidance for ${productName}.`
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="maison-size-guide-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-[#C2A477]/45 bg-[#F8F4EC] text-[#14120F] shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E8DCC8] bg-[#F8F4EC]/95 px-6 py-6 backdrop-blur-sm md:px-10">
              <div>
                <p className="eyebrow text-[#806747]">Maison Shamima</p>
                <h2
                  id="maison-size-guide-title"
                  className="mt-2 font-display text-3xl text-[#14120F] md:text-4xl"
                >
                  {t('sizeGuideTitle')}
                </h2>
                <p className="mt-1 font-display text-lg italic text-[#806747] rtl:not-italic">
                  {t('sizeGuideSubtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t('close')}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#E8DCC8] text-[#14120F] transition-colors hover:border-[#C2A477] hover:bg-[#C2A477] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.4} />
              </button>
            </div>

            <div className="px-6 py-8 md:px-10">
              {/* Unit Toggle + Reference Notice */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="max-w-xl text-xs leading-relaxed text-[#806747]">
                  {t('sizeGuideReferenceNote')}
                </p>

                <div
                  className="inline-flex shrink-0 self-start border border-[#E8DCC8] bg-[#E8DCC8]/30 p-0.5"
                  role="group"
                  aria-label="Measurement unit"
                >
                  <button
                    type="button"
                    onClick={() => setUnit('cm')}
                    aria-pressed={unit === 'cm'}
                    className={`eyebrow px-4 py-2 text-[0.65rem] transition-colors cursor-pointer ${
                      unit === 'cm'
                        ? 'bg-[#14120F] text-[#F8F4EC]'
                        : 'text-[#806747] hover:text-[#14120F]'
                    }`}
                  >
                    {t('centimetres')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnit('in')}
                    aria-pressed={unit === 'in'}
                    className={`eyebrow px-4 py-2 text-[0.65rem] transition-colors cursor-pointer ${
                      unit === 'in'
                        ? 'bg-[#14120F] text-[#F8F4EC]'
                        : 'text-[#806747] hover:text-[#14120F]'
                    }`}
                  >
                    {t('inches')}
                  </button>
                </div>
              </div>

              {/* Measurements Table */}
              <div className="mt-7 overflow-x-auto border border-[#E8DCC8]">
                <table className="w-full min-w-[560px] border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-[#E8DCC8] bg-[#E8DCC8]/55">
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#14120F]">
                        {t('size')}
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#806747]">
                        US
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#806747]">
                        UK
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#14120F]">
                        {t('measurementBust')} ({unit.toUpperCase()})
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#14120F]">
                        {t('measurementWaist')} ({unit.toUpperCase()})
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#14120F]">
                        {t('measurementHip')} ({unit.toUpperCase()})
                      </th>
                      <th className="eyebrow px-4 py-3.5 text-start font-medium text-[#14120F]">
                        {t('measurementLength')} ({unit.toUpperCase()})
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DCC8] tabular-nums">
                    {REFERENCE_SIZES.map((row) => (
                      <tr
                        key={row.size}
                        onClick={() => {
                          if (onSelectSize) {
                            onSelectSize(row.size);
                            onClose();
                          }
                        }}
                        className={`transition-colors hover:bg-[#E8DCC8]/35 ${
                          onSelectSize ? 'cursor-pointer' : ''
                        }`}
                      >
                        <td className="px-4 py-3.5 font-medium whitespace-nowrap text-[#14120F]">
                          {row.size}
                        </td>
                        <td className="px-4 py-3.5 text-[#806747]">{row.us}</td>
                        <td className="px-4 py-3.5 text-[#806747]">{row.uk}</td>
                        <td className="px-4 py-3.5 text-[#14120F]">
                          {unit === 'cm' ? row.bustCm : row.bustIn}
                        </td>
                        <td className="px-4 py-3.5 text-[#14120F]">
                          {unit === 'cm' ? row.waistCm : row.waistIn}
                        </td>
                        <td className="px-4 py-3.5 text-[#14120F]">
                          {unit === 'cm' ? row.hipCm : row.hipIn}
                        </td>
                        <td className="px-4 py-3.5 text-[#14120F]">
                          {unit === 'cm' ? row.lengthCm : row.lengthIn}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* How to Measure + Silhouette Diagram */}
              <div className="mt-10 grid items-center gap-8 border-t border-[#E8DCC8] pt-8 md:grid-cols-12">
                <div className="flex justify-center md:col-span-4">
                  <div className="w-full max-w-[210px] border border-[#E8DCC8] bg-[#E8DCC8]/25 p-5">
                    <svg
                      viewBox="0 0 180 260"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-full text-[#14120F]"
                      aria-hidden="true"
                    >
                      {/* Flowing abaya silhouette outline */}
                      <path
                        d="M74 22C74 27 81 31 90 31C99 31 106 27 106 22L134 36L154 134L132 138L124 72L134 238H46L56 72L48 138L26 134L46 36L74 22Z"
                        stroke="#14120F"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      {/* Center drape line */}
                      <line
                        x1="90"
                        y1="31"
                        x2="90"
                        y2="238"
                        stroke="#D4D0C8"
                        strokeWidth="0.9"
                        strokeDasharray="3 3"
                      />
                      {/* Bust guide */}
                      <line
                        x1="56"
                        y1="76"
                        x2="124"
                        y2="76"
                        stroke="#C2A477"
                        strokeWidth="1.2"
                      />
                      <circle cx="90" cy="76" r="2.5" fill="#C2A477" />
                      {/* Waist guide */}
                      <line
                        x1="54"
                        y1="106"
                        x2="126"
                        y2="106"
                        stroke="#806747"
                        strokeWidth="1.1"
                      />
                      {/* Hip guide */}
                      <line
                        x1="51"
                        y1="138"
                        x2="129"
                        y2="138"
                        stroke="#C2A477"
                        strokeWidth="1.2"
                      />
                      {/* Full Length vertical guide */}
                      <line
                        x1="158"
                        y1="26"
                        x2="158"
                        y2="238"
                        stroke="#806747"
                        strokeWidth="1"
                      />
                      <line
                        x1="154"
                        y1="26"
                        x2="162"
                        y2="26"
                        stroke="#806747"
                        strokeWidth="1"
                      />
                      <line
                        x1="154"
                        y1="238"
                        x2="162"
                        y2="238"
                        stroke="#806747"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                </div>

                <div className="space-y-5 md:col-span-8">
                  <p className="eyebrow text-[#806747]">{t('howToMeasure')}</p>
                  <div className="grid gap-5 sm:grid-cols-3">
                    <div>
                      <p className="font-display text-lg text-[#14120F]">
                        01. {t('measureStep1Title')}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#806747]">
                        {t('measureStep1Body')}
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-lg text-[#14120F]">
                        02. {t('measureStep2Title')}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#806747]">
                        {t('measureStep2Body')}
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-lg text-[#14120F]">
                        03. {t('measureStep3Title')}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#806747]">
                        {t('measureStep3Body')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <a
                      href={whatsAppFitHref}
                      target="_blank"
                      rel="noreferrer"
                      className={luxButtonClass('dark')}
                    >
                      {t('needFitAdvice')}
                    </a>
                    <Link
                      to={`/bespoke?garment=${encodeURIComponent(productName)}`}
                      onClick={onClose}
                      className={luxButtonClass('outline')}
                    >
                      {t('ctaBespoke')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
