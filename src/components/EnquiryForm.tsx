import React, { useState } from 'react';
import { buildWhatsAppUrl } from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { luxButtonClass } from './Motion';

const INPUT_CLASS =
  'w-full border-b border-[#E8DCC8] bg-transparent py-3 text-sm text-[#14120F] outline-none transition-colors focus:border-[#C2A477] placeholder:text-[#806747]';

export function EnquiryForm({
  kind,
  defaultGarment = '',
  defaultOccasion = '',
}: {
  kind: 'bespoke' | 'contact' | 'wholesale';
  defaultGarment?: string;
  defaultOccasion?: string;
}) {
  const { t } = useLang();
  const { addEnquiry, whatsappConfig } = useStore();
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [whatsAppUrl, setWhatsAppUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    const formData = new FormData(e.currentTarget);
    const details: Record<string, string> = {};
    for (const [key, val] of formData.entries()) {
      const str = String(val).trim();
      if (str) details[key] = str;
    }

    if (!details.name || !details.email || !details.message) {
      setErrorMsg(
        kind === 'bespoke'
          ? 'Please complete your name, email, and design vision.'
          : kind === 'wholesale'
            ? 'Please complete your contact name, email, and stockist enquiry details.'
            : 'Please complete your name, email, and message.'
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) {
      setErrorMsg(t('invalidEmail'));
      return;
    }

    const record = addEnquiry(kind, details);
    const lines = [
      kind === 'bespoke'
        ? `Bespoke Couture Enquiry (${record.reference})`
        : kind === 'wholesale'
          ? `Wholesale & Boutique Stockist Enquiry (${record.reference})`
          : `Private Client Enquiry (${record.reference})`,
      ...Object.entries(details).map(([k, v]) => `${k}: ${v}`),
    ];
    const url = buildWhatsAppUrl(lines.join('\n'), whatsappConfig.contactNumber);
    setWhatsAppUrl(url);
    setSubmittedRef(record.reference);
  };

  if (submittedRef) {
    return (
      <div className="border border-[#E8DCC8] bg-[#F8F4EC] px-8 py-12 text-center">
        <p className="eyebrow text-[#806747]">{t('enquiryReference')}</p>
        <p className="mt-2 font-display text-2xl tracking-wider text-[#14120F]" dir="ltr">
          {submittedRef}
        </p>
        <div className="hairline mx-auto my-6" />
        <p className="font-display text-2xl leading-relaxed text-[#14120F]">
          {t('thanks')}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {whatsAppUrl && (
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noreferrer"
              className={luxButtonClass('dark')}
            >
              {t('continueWhatsApp')}
            </a>
          )}
          <button
            type="button"
            onClick={() => setSubmittedRef(null)}
            className={luxButtonClass('outline')}
          >
            {t('send')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="grid gap-6 sm:grid-cols-2" onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor={`${kind}-name`} className="sr-only">
          {t('formName')}
        </label>
        <input
          id={`${kind}-name`}
          name="name"
          type="text"
          required
          placeholder={`${t('formName')} *`}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${kind}-email`} className="sr-only">
          {t('formEmail')}
        </label>
        <input
          id={`${kind}-email`}
          name="email"
          type="email"
          required
          placeholder={`${t('formEmail')} *`}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${kind}-phone`} className="sr-only">
          {t('formPhone')}
        </label>
        <input
          id={`${kind}-phone`}
          name="phone"
          type="tel"
          placeholder={t('formPhone')}
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor={`${kind}-country`} className="sr-only">
          {t('formCountry')}
        </label>
        <input
          id={`${kind}-country`}
          name="country"
          type="text"
          placeholder={t('formCountry')}
          className={INPUT_CLASS}
        />
      </div>

      {kind === 'bespoke' && (
        <>
          <div>
            <label htmlFor="bespoke-garment" className="sr-only">
              {t('formGarment')}
            </label>
            <input
              id="bespoke-garment"
              name="garment"
              type="text"
              defaultValue={defaultGarment}
              placeholder={t('formGarment')}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="bespoke-occasion" className="sr-only">
              {t('formOccasion')}
            </label>
            <input
              id="bespoke-occasion"
              name="occasion"
              type="text"
              defaultValue={defaultOccasion}
              placeholder={t('formOccasion')}
              className={INPUT_CLASS}
            />
          </div>
        </>
      )}

      {kind === 'wholesale' && (
        <>
          <div>
            <label htmlFor="wholesale-boutique" className="sr-only">
              Boutique / Showroom Name
            </label>
            <input
              id="wholesale-boutique"
              name="boutique"
              type="text"
              placeholder="Boutique / Department Store Name"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="wholesale-volume" className="sr-only">
              Estimated Seasonal Order Volume
            </label>
            <input
              id="wholesale-volume"
              name="volume"
              type="text"
              placeholder="Target Season / Capsule Quantity"
              className={INPUT_CLASS}
            />
          </div>
        </>
      )}

      {kind === 'contact' && defaultOccasion && (
        <div className="sm:col-span-2">
          <label htmlFor="contact-occasion" className="sr-only">
            {t('formOccasion')}
          </label>
          <input
            id="contact-occasion"
            name="subject"
            type="text"
            defaultValue={defaultOccasion}
            placeholder={t('formOccasion')}
            className={INPUT_CLASS}
          />
        </div>
      )}

      <div className="sm:col-span-2">
        <label htmlFor={`${kind}-message`} className="sr-only">
          {t(kind === 'bespoke' ? 'formMessage' : 'formMessageContact')}
        </label>
        <textarea
          id={`${kind}-message`}
          name="message"
          rows={4}
          required
          placeholder={`${t(kind === 'bespoke' ? 'formMessage' : 'formMessageContact')} *`}
          className={INPUT_CLASS}
        />
      </div>

      {errorMsg && (
        <p role="alert" className="sm:col-span-2 text-sm text-[#29211C]">
          {errorMsg}
        </p>
      )}

      <div className="sm:col-span-2 pt-2">
        <button type="submit" className={luxButtonClass('dark')}>
          {t(kind === 'bespoke' ? 'bespokeCta' : 'send')}
        </button>
      </div>
    </form>
  );
}
