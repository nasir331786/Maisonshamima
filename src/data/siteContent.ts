import type { CollectionSlug, LocalizedText } from './catalog.ts';

export interface WebsiteContentConfig {
  announcementBar: LocalizedText;
  hero: {
    title: LocalizedText;
    statement: LocalizedText;
    body: LocalizedText;
    ctaDiscover: LocalizedText;
    ctaBespoke: LocalizedText;
    heroImage: string;
  };
  promotionalBanner: {
    enabled: boolean;
    eyebrow: LocalizedText;
    headline: LocalizedText;
    body: LocalizedText;
    ctaLabel: LocalizedText;
    ctaLink: string;
  };
  featuredCollection: {
    slug: CollectionSlug;
    eyebrow: LocalizedText;
    title: LocalizedText;
    subtitle: LocalizedText;
  };
  storyContent: {
    eyebrow: LocalizedText;
    headline: LocalizedText;
    intro: LocalizedText;
    paragraphOne: LocalizedText;
    paragraphTwo: LocalizedText;
    quote: LocalizedText;
  };
  contactDetails: {
    email: string;
    whatsappNumber: string;
    whatsappDisplay: string;
    studioHours: LocalizedText;
    atelierLocation: LocalizedText;
    instagramUrl: string;
    tiktokUrl: string;
    pinterestUrl: string;
  };
  footerContent: {
    newsletterTitle: LocalizedText;
    newsletterBody: LocalizedText;
    tagline: LocalizedText;
    rights: LocalizedText;
  };
}

export const DEFAULT_WEBSITE_CONTENT: WebsiteContentConfig = {
  announcementBar: {
    en: 'Bespoke luxury abaya couture · Express international dispatch · Order direct online',
    ar: 'أزياء عبايات فاخرة · شحن دولي سريع · اطلبي مباشرة عبر الموقع',
  },
  hero: {
    title: {
      en: 'An Expression of Timeless Elegance',
      ar: 'تعبيرٌ عن أناقةٍ خالدة',
    },
    statement: {
      en: 'THE ART OF TIMELESS ELEGANCE',
      ar: 'فنّ الأناقة الخالدة',
    },
    body: {
      en: 'Hand-embellished luxury abaya couture, pure silks, and tailored modest silhouettes crafted for women of quiet distinction.',
      ar: 'أزياء عبايات فاخرة مطرّزة يدوياً، من الحرير الخالص والقصّات الراقية المصممة بعناية.',
    },
    ctaDiscover: {
      en: 'Explore Abayas',
      ar: 'استكشفي العبايات',
    },
    ctaBespoke: {
      en: 'Commission Bespoke Abaya',
      ar: 'اطلبي عباية مفصّلة',
    },
    heroImage: '/assets/products/queen-mother-lace-abaya-set.jpg',
  },
  promotionalBanner: {
    enabled: false,
    eyebrow: {
      en: 'Private Atelier Privilege',
      ar: 'امتياز المشغل الخاص',
    },
    headline: {
      en: 'Complimentary Express Couture Dispatch Worldwide',
      ar: 'شحن دولي سريع مجاني لإبداعات الدار',
    },
    body: {
      en: 'Every Maison Shamima creation arrives in signature archival garment packaging with complimentary international courier delivery.',
      ar: 'تصل كل قطعة من ميزون شميمة بتغليف فاخر مع خدمة شحن دولي سريع.',
    },
    ctaLabel: {
      en: 'Shop Signature Abayas',
      ar: 'تسوّقي العبايات المميّزة',
    },
    ctaLink: '/shop',
  },
  featuredCollection: {
    slug: 'crystal-lace',
    eyebrow: {
      en: 'Signature Edit',
      ar: 'التشكيلة المميزة',
    },
    title: {
      en: 'Most Requested Abayas',
      ar: 'العبايات الأكثر طلباً',
    },
    subtitle: {
      en: 'Architectural silk, crystal lace, and delicate beadwork crafted to move with understated grace.',
      ar: 'حرير معماري ودانتيل كريستال وتطريز يدوي يمنح إطلالة فاخرة متوازنة.',
    },
  },
  storyContent: {
    eyebrow: {
      en: 'Our Heritage',
      ar: 'قصتنا وتراثنا',
    },
    headline: {
      en: 'A Sanctuary of Modest Silk & Quiet Permanence',
      ar: 'دارٌ للحرير المحتشم والأناقة الهادئة',
    },
    intro: {
      en: 'Maison Shamima unites disciplined architectural tailoring with heirloom hand-embellishment—each abaya draped in pure silk, airy organza, and luminous crystal beadwork.',
      ar: 'تجمع ميزون شميمة بين الخياطة المعمارية المتقنة والتطريز اليدوي المتوارث عبر حرير خالص وأورجانزا انسيابية وخرز كريستالي دقيق.',
    },
    paragraphOne: {
      en: 'Every garment begins with cloth selection: flowing Korean nida, pure mulberry silk, and custom-dyed French lace chosen for luminous movement without weight.',
      ar: 'تبدأ كل قطعة باختيار الأقمشة الفاخرة من الندى الكوري والحرير الطبيعي والدانتيل المصبوغ خصيصاً لانسيابية راقية.',
    },
    paragraphTwo: {
      en: 'Our artisans dedicate between twenty-eight and sixty hours of needlework to a single piece, ensuring interior seams feel as poised against the skin as the silhouette appears from afar.',
      ar: 'يكرّس حرفيونا عشرات الساعات من العمل اليدوي المتقن لتبدو كل عباية متقنة من الداخل والخارج على حدٍ سواء.',
    },
    quote: {
      en: 'True luxury never hurries; it reveals itself in drape, proportion, and stillness.',
      ar: 'الفخامة الحقيقية لا تتعجّل؛ بل تتجلّى في الانسيابية والتوازن والهدوء.',
    },
  },
  contactDetails: {
    email: 'concierge@maisonshamima.com',
    whatsappNumber: '918828154785',
    whatsappDisplay: '+91 88281 54785',
    studioHours: {
      en: 'Saturday – Thursday · 10:00 AM – 8:00 PM GST',
      ar: 'السبت – الخميس · 10:00 صباحاً – 8:00 مساءً',
    },
    atelierLocation: {
      en: 'Private Client Atelier · Worldwide Courier Dispatch',
      ar: 'مشغل العميلات الخاصّات · شحن دولي لجميع أنحاء العالم',
    },
    instagramUrl: 'https://instagram.com/maisonshamima',
    tiktokUrl: 'https://tiktok.com/@maisonshamima',
    pinterestUrl: 'https://pinterest.com/maisonshamima',
  },
  footerContent: {
    newsletterTitle: {
      en: 'Private Correspondence',
      ar: 'المراسلات الخاصة',
    },
    newsletterBody: {
      en: 'Receive private invitations to seasonal abaya unveilings and bespoke salon appointments.',
      ar: 'احصلي على دعوات خاصة لإطلاقات العبايات الموسمية ومواعيد التفصيل الخاص.',
    },
    tagline: {
      en: 'THE ART OF TIMELESS ELEGANCE',
      ar: 'فنّ الأناقة الخالدة',
    },
    rights: {
      en: 'All rights reserved. International Luxury Abaya Couture.',
      ar: 'جميع الحقوق محفوظة. دار أزياء العبايات الفاخرة.',
    },
  },
};
