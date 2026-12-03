import type { LocalizedText } from './catalog';

export type VideoCategory =
  | 'signature-abaya'
  | 'hand-embroidery'
  | 'crystal-lace'
  | 'occasion-abaya'
  | 'bridal-abaya'
  | 'craftsmanship'
  | 'bespoke';

export interface ShowcaseVideoItem {
  id: string;
  number: string;
  category: VideoCategory;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  captionText: string;
  videoUrl: string;
  webmUrl?: string;
  posterUrl: string;
  duration: string;
  displayOrder: number;
  enabled: boolean;
  isPlaceholder?: boolean;
  collectionLink: string;
  collectionLabel: LocalizedText;
}

export interface HeroVideoConfig {
  enabled: boolean;
  selectedVideoId: string; // 'campaign-default' or an item id
  desktopVideoUrl: string;
  desktopWebmUrl?: string;
  desktopPosterUrl: string;
  mobileVideoUrl: string;
  mobileWebmUrl?: string;
  mobilePosterUrl: string;
  headline: string;
  tagline: string;
}

export interface CraftsmanshipVideoConfig {
  enabled: boolean;
  title: LocalizedText;
  description: LocalizedText;
  captionText: string;
  videoUrl: string;
  webmUrl?: string;
  posterUrl: string;
}

export interface VideoShowcaseSnapshot {
  hero: HeroVideoConfig;
  craftsmanship: CraftsmanshipVideoConfig;
  items: ShowcaseVideoItem[];
}

export const DEFAULT_VIDEO_SHOWCASE: VideoShowcaseSnapshot = {
  hero: {
    enabled: true,
    selectedVideoId: 'campaign-default',
    desktopVideoUrl: '/assets/videos/hero-campaign-desktop.mp4',
    desktopWebmUrl: '/assets/videos/hero-campaign-desktop.webm',
    desktopPosterUrl: '/assets/videos/hero-campaign-poster.jpg',
    mobileVideoUrl: '/assets/videos/hero-campaign-mobile.mp4',
    mobileWebmUrl: '/assets/videos/hero-campaign-mobile.webm',
    mobilePosterUrl: '/assets/videos/hero-campaign-mobile-poster.jpg',
    headline: 'MAISON SHAMIMA',
    tagline: 'THE ART OF TIMELESS ELEGANCE',
  },
  craftsmanship: {
    enabled: true,
    title: {
      en: 'Inside the Detail: Crystal Placement & Finishing',
      ar: 'داخل التفاصيل: تثبيت الكريستال واللمسات الأخيرة',
    },
    description: {
      en: 'An intimate visual study of authentic garment finishing—dense aurora crystal collars, hand-knotted bead seams, emerald-to-crimson dye depth, and fluid lace borders inspected up close.',
      ar: 'دراسة بصرية قريبة لتفاصيل الإتقان في قطع الدار—ياقات الكريستال المتألّقة، خطّ التطريز اليدوي، وعمق الألوان والحواف الرقيقة.',
    },
    captionText:
      'Macro textile study capturing hand-applied crystal collars, beaded vertical seams, lavender iridescent knotting, and split ruby cuffs on Maison Shamima couture garments.',
    videoUrl: '/assets/videos/craftsmanship-story.mp4',
    webmUrl: '/assets/videos/craftsmanship-story.webm',
    posterUrl: '/assets/videos/craftsmanship-story-poster.jpg',
  },
  items: [
    {
      id: 'world-signature-abaya',
      number: '01',
      category: 'signature-abaya',
      title: {
        en: 'The Signature Abaya Collection',
        ar: 'مجموعة العبايات المميّزة',
      },
      subtitle: {
        en: 'Noir Crystal Lace · 96 Hours of Handwork',
        ar: 'الدانتيل الكريستالي الأسود · 96 ساعة عمل يدوي',
      },
      description: {
        en: 'Full-length Korean Nidha crepe framed with crystal-set French lace panels and tonal midnight beadwork that glides effortlessly with every step.',
        ar: 'كريب ندى فاخر مزيّن بألواح الدانتيل الفرنسي المرصّعة بالكريستال الأسود وتنسدل بأناقة هادئة.',
      },
      captionText:
        'Signature Noir Yalwa abaya captured in soft interior light showcasing cascading lace panels and hand-stoned black crystals.',
      videoUrl: '/assets/aistudio/snapgram.io_d8lthrkenh93_7115b4f6.mp4',
      posterUrl: '/assets/video-posters/noir-yalwa-lace.jpg',
      duration: '0:09',
      displayOrder: 1,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/collections/handbeaded',
      collectionLabel: {
        en: 'Explore Signature Abayas',
        ar: 'استكشفي العبايات المميّزة',
      },
    },
    {
      id: 'world-hand-embroidery',
      number: '02',
      category: 'hand-embroidery',
      title: {
        en: 'The Art of Hand Embroidery',
        ar: 'فنّ التطريز اليدوي',
      },
      subtitle: {
        en: 'Japanese Seed Beads & Aurora Crystals',
        ar: 'الخرز الياباني والكريستال القزحي',
      },
      description: {
        en: 'Close-range inspection of baguette, marquise, and teardrop crystals individually stitched onto dyed crepe seams and scalloped cuffs.',
        ar: 'تفاصيل دقيقة لأحجار الكريستال المنسوجة يدويًا حبةً بحبة على امتداد الدرزات والأكمام.',
      },
      captionText:
        'Macro view of lilac-lavender abaya showcasing iridescent baguette and marquise crystals sewn tightly along the centre placket.',
      videoUrl: '/assets/aistudio/snapgram.io_l3yezmhogok9_520fac3c.mp4',
      posterUrl: '/assets/video-posters/lavender-iridescent-crystal.jpg',
      duration: '0:14',
      displayOrder: 2,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/craftsmanship',
      collectionLabel: {
        en: 'Discover Craftsmanship',
        ar: 'اكتشفي الحِرفة',
      },
    },
    {
      id: 'world-occasion-abaya',
      number: '03',
      category: 'occasion-abaya',
      title: {
        en: 'Occasion Abaya Couture',
        ar: 'عبايات المناسبات الراقية',
      },
      subtitle: {
        en: 'Deep Burgundy · Fluid Evening Abaya Drape',
        ar: 'عنابي عميق · انسيابية عبايات السهرة',
      },
      description: {
        en: 'Evening abaya sets sculpted for graceful movement, uniting sheer plum crystal-lace overlays with luminous tonal beadwork.',
        ar: 'عبايات مسائية مصمّمة لحركة انسيابية تجمع الدانتيل العنابي الشفاف بتطريز كريستالي متناغم.',
      },
      captionText:
        'Burgundy crystal-beaded flowing evening abaya in gentle motion showing sheen, lace border hem, and draped weight.',
      videoUrl: '/assets/aistudio/snapgram.io_xpb52fobagjj_e2c5001b.mp4',
      posterUrl: '/assets/video-posters/burgundy-yalwa-lace.jpg',
      duration: '0:08',
      displayOrder: 3,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/collections/crystal-lace',
      collectionLabel: {
        en: 'Explore Crystal Lace Abayas',
        ar: 'استكشفي عبايات الدانتيل',
      },
    },
    {
      id: 'world-bridal-abaya',
      number: '04',
      category: 'bridal-abaya',
      title: {
        en: 'Bridal & Cape Abayas',
        ar: 'عبايات الزفاف والكيب',
      },
      subtitle: {
        en: 'Sweeping Cape & Chevron Abaya Silhouette',
        ar: 'قصّة الكيب الواسعة والتطريز الهندسي',
      },
      description: {
        en: 'Architectural cape abayas and chevron-beaded silhouettes where cascading sleeves frame structured modest collars and bordered shaylas.',
        ar: 'عبايات الكيب الفاخرة بتطريز الكريستال الهندسي المتناغم من الكتفين حتى المعصم مع الشيلة المطابقة.',
      },
      captionText:
        'Noir chevron-beaded cape abaya revealing layered crystal arcs across the yoke, sleeves, and draped shayla framing.',
      videoUrl: '/assets/aistudio/snapgram.io_d6ogjjoxbzko_1df30aa2.mp4',
      posterUrl: '/assets/video-posters/noir-chevron-beaded.jpg',
      duration: '0:11',
      displayOrder: 4,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/collections/bridal',
      collectionLabel: {
        en: 'Explore Bridal Abayas',
        ar: 'استكشفي عبايات الزفاف',
      },
    },
    {
      id: 'world-behind-craftsmanship',
      number: '05',
      category: 'craftsmanship',
      title: {
        en: 'Behind the Craftsmanship',
        ar: 'تفاصيل الإتقان اليدوي',
      },
      subtitle: {
        en: 'Olive & Amber · Dual-Column Crystal Finishing',
        ar: 'زيتوني وعنبري · إنهاء الكريستال المزدوج',
      },
      description: {
        en: 'Patient surface finishing on olive and bronze Nidha crepe—clean collar alignments, weighted cuffs, and balanced bead density inspected garment by garment.',
        ar: 'عناية فائقة بالتفاصيل على الكريب الزيتوني والبرونزي، مع توازن وزن الأكمام ودقّة التطريز على كل قطعة.',
      },
      captionText:
        'Authentic garment study inspecting vertical bronze crystal lines and beaded sleeve tassels across olive and amber Nidha crepe.',
      videoUrl: '/assets/aistudio/snapgram.io_z2q7qqe3kdpy_d182b03a.mp4',
      posterUrl: '/assets/video-posters/olive-amber-trim.jpg',
      duration: '0:34',
      displayOrder: 5,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/craftsmanship',
      collectionLabel: {
        en: 'View Craftsmanship Story',
        ar: 'شاهدي قصة الحِرفة',
      },
    },
    {
      id: 'world-bespoke-experience',
      number: '06',
      category: 'bespoke',
      title: {
        en: 'The Bespoke Experience',
        ar: 'تجربة التفصيل الخاص',
      },
      subtitle: {
        en: 'Personalised Shades, Length & Crystal Tones',
        ar: 'تخصيص الألوان والطول ودرجات الكريستال',
      },
      description: {
        en: 'Your colourway, your proportions: preview cuff embellishments across signature hues—from lavender and chocolate to obsidian and antique gold.',
        ar: 'لونكِ ومقاسكِ كما تحبّين: استعرضي تطريز الأكمام عبر درجات اللافندر والشوكولاتة والأسود والذهبي المعتّق.',
      },
      captionText:
        'Multi-shade bespoke cuff showcase transitioning across custom lavender, black, cocoa, and olive-gold sleeve beadwork.',
      videoUrl: '/assets/aistudio/snapgram.io_faf1atwsjzex_5ce18ac7.mp4',
      posterUrl: '/assets/video-posters/cuff-shade-showcase.jpg',
      duration: '0:10',
      displayOrder: 6,
      enabled: true,
      isPlaceholder: false,
      collectionLink: '/bespoke',
      collectionLabel: {
        en: 'Begin Bespoke Consultation',
        ar: 'ابدئي التفصيل الخاص',
      },
    },
  ],
};
