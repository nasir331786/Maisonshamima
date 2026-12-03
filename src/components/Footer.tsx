import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  buildWhatsAppUrl,
  INTERNATIONAL_REGIONS,
  WHATSAPP_DISPLAY,
} from '../data/catalog';
import { useLang } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { BrandWordmark } from './BrandWordmark';

export function Footer() {
  const { t, pick } = useLang();
  const { regionCode, currencyCode, whatsappConfig, setCookiePreference, trackEvent } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const currentRegion =
    INTERNATIONAL_REGIONS.find((r) => r.code === regionCode) ?? INTERNATIONAL_REGIONS[0];

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    trackEvent('newsletter_subscribe', { region: regionCode });
  };

  return (
    <footer className="bg-[#14120F] text-[#F8F4EC]">
      {/* Correspondence Newsletter */}
      <div className="border-b border-[#F8F4EC]/10">
        <div className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16 text-center">
          <BrandWordmark variant="crest" tone="light" showDescriptor />
          <p className="eyebrow mt-8 text-[#C2A477]">{t('newsletterTitle')}</p>
          <p className="mt-3 max-w-md text-sm text-[#E8DCC8]/80">{t('newsletterBody')}</p>
          {subscribed ? (
            <p className="mt-8 font-display text-2xl text-[#F8F4EC]">{t('subscribed')}</p>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="mt-8 flex w-full max-w-md border-b border-[#F8F4EC]/30 transition-colors focus-within:border-[#C2A477]"
            >
              <label htmlFor="footer-newsletter" className="sr-only">
                {t('formEmail')}
              </label>
              <input
                id="footer-newsletter"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('formEmail')}
                className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[#F8F4EC] outline-none placeholder:text-[#806747]"
              />
              <button
                type="submit"
                className="eyebrow px-3 py-3 text-[#C2A477] transition-colors hover:text-[#F8F4EC] cursor-pointer"
              >
                {t('subscribe')}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
          <p className="font-display text-3xl tracking-[0.28em] text-[#F8F4EC]" dir="ltr">
            MAISON SHAMIMA
          </p>
          <p
            className="mt-2 text-xl text-[#C2A477]"
            style={{ fontFamily: 'var(--font-arabic)' }}
          >
            شَمِيمَة
          </p>
          <p className="eyebrow mt-8 text-[#F8F4EC]">{t('footerTag')}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#E8DCC8]/75">
            {t('heroStatement')}
          </p>
          <div className="mt-6 max-w-sm border-t border-[#F8F4EC]/10 pt-5">
            <p className="text-xs text-[#E8DCC8]/80">
              {t('regionLabel')}: <span className="text-[#F8F4EC]">{pick(currentRegion.name)} · {currencyCode}</span>
            </p>
            <p className="mt-1 text-xs text-[#E8DCC8]/70">{t('currencyNote')}</p>
          </div>
        </div>

        <div>
          <p className="eyebrow mb-5 text-[#C2A477]">{t('footerMaison')}</p>
          <ul className="space-y-3 text-sm text-[#E8DCC8]/80">
            <li>
              <Link to="/shop" className="transition-colors hover:text-[#F8F4EC]">
                {t('navCollections')}
              </Link>
            </li>
            <li>
              <Link to="/new-arrivals" className="transition-colors hover:text-[#F8F4EC]">
                {t('newArrivals')}
              </Link>
            </li>
            <li>
              <Link to="/our-story" className="transition-colors hover:text-[#F8F4EC]">
                {t('navStory')}
              </Link>
            </li>
            <li>
              <Link to="/craftsmanship" className="transition-colors hover:text-[#F8F4EC]">
                {t('navCraft')}
              </Link>
            </li>
            <li>
              <Link to="/bespoke" className="transition-colors hover:text-[#F8F4EC]">
                {t('navBespoke')}
              </Link>
            </li>
            <li>
              <Link to="/compare" className="transition-colors hover:text-[#F8F4EC]">
                {t('compareCreations')}
              </Link>
            </li>
            <li>
              <Link to="/wishlist" className="transition-colors hover:text-[#F8F4EC]">
                {t('wishlist')}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-5 text-[#C2A477]">{t('footerClient')}</p>
          <ul className="space-y-3 text-sm text-[#E8DCC8]/80">
            <li>
              <Link to="/contact" className="transition-colors hover:text-[#F8F4EC]">
                {t('privateServices')}
              </Link>
            </li>
            <li>
              <Link to="/contact?kind=wholesale" className="transition-colors hover:text-[#F8F4EC]">
                {t('wholesaleEnquiry')}
              </Link>
            </li>
            <li>
              <Link to="/account" className="transition-colors hover:text-[#F8F4EC]">
                {t('account')}
              </Link>
            </li>
            <li>
              <Link to="/shipping-returns" className="transition-colors hover:text-[#F8F4EC]">
                {t('shippingReturns')}
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="transition-colors hover:text-[#F8F4EC]">
                {t('privacy')}
              </Link>
            </li>
            <li>
              <Link to="/terms" className="transition-colors hover:text-[#F8F4EC]">
                {t('terms')}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => setCookiePreference('unset')}
                className="text-start transition-colors hover:text-[#F8F4EC] cursor-pointer"
              >
                {t('privacyPreferences')}
              </button>
            </li>
            <li>
              <a
                href={buildWhatsAppUrl(undefined, whatsappConfig.contactNumber)}
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-[#C2A477]"
                dir="ltr"
              >
                WhatsApp · {WHATSAPP_DISPLAY}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-[#F8F4EC]/10 px-6 py-6 text-center text-xs text-[#E8DCC8]/75">
        <p>
          © {new Date().getFullYear()} Maison Shamima. {t('rights')}
        </p>
      </div>
    </footer>
  );
}
