export type WhatsAppPageKey =
  | 'home'
  | 'shop'
  | 'collections'
  | 'product'
  | 'bespoke'
  | 'contact'
  | 'bag'
  | 'other';

export const WHATSAPP_PAGE_LABELS: Record<WhatsAppPageKey, string> = {
  home: 'Home Page',
  shop: 'Shop & New Arrivals',
  collections: 'Collections',
  product: 'Product Pages',
  bespoke: 'Bespoke Couture',
  contact: 'Contact & Wholesale',
  bag: 'Shopping Bag',
  other: 'Story, Craft, Wishlist & Other',
};

export interface WhatsAppConfig {
  enabled: boolean;
  showLabel: boolean;
  labelText: string;
  productSpecificEnquiry: boolean;
  contactNumber: string;
  welcomeMessage: string;
  position: 'bottom-right' | 'bottom-left';
  enabledPages: Record<WhatsAppPageKey, boolean>;
}

/**
 * Default Maison Shamima WhatsApp Concierge Configuration.
 * Uses the owner-supplied WhatsApp business number: +91 88281 54785 (918828154785).
 * Editable in session via the Atelier Settings panel on /admin or updated directly here for deployment defaults.
 */
export const DEFAULT_WHATSAPP_CONFIG: WhatsAppConfig = {
  enabled: true,
  showLabel: false,
  labelText: 'Private Concierge',
  productSpecificEnquiry: true,
  contactNumber: '918828154785',
  welcomeMessage:
    'Hello Maison Shamima, I would like to speak with a Private Client Advisor.',
  position: 'bottom-right',
  enabledPages: {
    home: true,
    shop: true,
    collections: true,
    product: false, // Product pages include a dedicated inline WhatsApp enquiry CTA
    bespoke: true,
    contact: true,
    bag: false, // Keeps mobile checkout CTA completely unobstructed
    other: true,
  },
};

export function formatWhatsAppHref(number: string, message?: string): string {
  const sanitized = number.replace(/[^\d]/g, '') || DEFAULT_WHATSAPP_CONFIG.contactNumber;
  if (!message) return `https://wa.me/${sanitized}`;
  return `https://wa.me/${sanitized}?text=${encodeURIComponent(message)}`;
}

export function resolveWhatsAppPageKey(pathname: string): WhatsAppPageKey {
  if (pathname === '/' || pathname === '') return 'home';
  if (pathname === '/shop' || pathname === '/new-arrivals') return 'shop';
  if (pathname.startsWith('/collections/')) return 'collections';
  if (pathname.startsWith('/product/')) return 'product';
  if (pathname === '/bespoke') return 'bespoke';
  if (pathname === '/contact') return 'contact';
  if (pathname === '/bag') return 'bag';
  return 'other';
}
