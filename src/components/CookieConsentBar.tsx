import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';
import { useLang } from '../context/LanguageContext';

export function CookieConsentBar() {
  const { t } = useLang();
  const { cookiePreference, setCookiePreference } = useStore();

  return (
    <AnimatePresence>
      {cookiePreference === 'unset' && (
        <motion.aside
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          aria-label={t('privacyPreferences')}
          className="fixed bottom-4 start-4 end-20 sm:end-auto z-40 sm:max-w-sm border border-[#C2A477]/45 bg-[#14120F]/96 p-4 sm:p-5 text-[#F8F4EC] shadow-2xl sm:bottom-6 sm:start-6"
        >
          <p className="eyebrow text-[0.6rem] text-[#C2A477]">
            {t('privacyPreferences')}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[#E8DCC8]/85">
            Maison Shamima uses essential browser storage for your bag, saved creations,
            language preference, and recently viewed pieces.{' '}
            <Link to="/privacy" className="text-[#C2A477] underline underline-offset-4">
              {t('privacy')}
            </Link>
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setCookiePreference('all')}
              className="eyebrow bg-[#F8F4EC] px-4 py-2 text-[0.6rem] text-[#14120F] transition-colors hover:bg-[#C2A477] cursor-pointer"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => setCookiePreference('essential')}
              className="eyebrow border border-[#E8DCC8]/40 px-4 py-2 text-[0.6rem] text-[#E8DCC8] transition-colors hover:border-[#C2A477] hover:text-[#C2A477] cursor-pointer"
            >
              Essential Only
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
