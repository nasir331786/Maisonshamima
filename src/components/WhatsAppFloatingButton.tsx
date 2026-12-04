import React from 'react';
import { useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import {
  formatWhatsAppHref,
  resolveWhatsAppPageKey,
} from '../config/whatsappConfig';
import { useStore } from '../context/StoreContext';

export function WhatsAppFloatingButton() {
  const { pathname } = useLocation();
  const {
    whatsappConfig,
    activeProductContext,
    cookiePreference,
    trackEvent,
    isBagOpen,
    isSearchOpen,
  } = useStore();

  if (!whatsappConfig.enabled || isBagOpen || isSearchOpen) {
    return null;
  }

  // Never show on checkout, auth, or atelier admin routes
  if (
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/auth')
  ) {
    return null;
  }

  const pageKey = resolveWhatsAppPageKey(pathname);
  if (!whatsappConfig.enabledPages[pageKey]) {
    return null;
  }

  const messageLines = [whatsappConfig.welcomeMessage];
  if (whatsappConfig.productSpecificEnquiry && activeProductContext) {
    const contextDetails = [
      activeProductContext.name,
      activeProductContext.colour
        ? `${activeProductContext.colour}${activeProductContext.colourCode ? ` (${activeProductContext.colourCode})` : ''}`
        : '',
      activeProductContext.size ? `Size ${activeProductContext.size}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    if (contextDetails) {
      messageLines.push(`Creation of interest: ${contextDetails}`);
    }
  }

  const href = formatWhatsAppHref(
    whatsappConfig.contactNumber,
    messageLines.join('\n')
  );

  // Avoid overlap with mobile sticky Quick-Buy bar on PDPs or unset cookie notice
  const isProductPage = pathname.startsWith('/product/');
  const bottomOffsetClass =
    cookiePreference === 'unset'
      ? 'bottom-28 sm:bottom-20'
      : isProductPage
        ? 'bottom-20 lg:bottom-6'
        : 'bottom-6';

  const horizontalClass =
    whatsappConfig.position === 'bottom-left'
      ? 'start-5 sm:start-6'
      : 'end-5 sm:end-6';

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp Private Client Concierge"
      title="WhatsApp Private Client Concierge"
      onClick={() =>
        trackEvent('whatsapp_click', {
          source: 'floating-concierge',
          page: pageKey,
          slug: activeProductContext?.slug || '',
        })
      }
      className={`fixed z-30 flex h-12 items-center justify-center border border-[#C2A477]/70 bg-[#14120F]/95 text-[#F8F4EC] shadow-lg backdrop-blur-sm transition-transform duration-300 hover:scale-105 hover:border-[#C2A477] hover:text-[#C2A477] ${
        whatsappConfig.showLabel && whatsappConfig.labelText
          ? 'gap-2.5 px-4'
          : 'w-12'
      } ${bottomOffsetClass} ${horizontalClass}`}
    >
      <MessageCircle className="h-5 w-5 text-[#C2A477]" strokeWidth={1.5} />
      {whatsappConfig.showLabel && whatsappConfig.labelText && (
        <span className="hidden sm:inline eyebrow text-[0.58rem] whitespace-nowrap">
          {whatsappConfig.labelText}
        </span>
      )}
    </a>
  );
}
