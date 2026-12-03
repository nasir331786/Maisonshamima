import {
  COLOUR_FAMILIES,
  RECOLOUR_SHADE_LIBRARY,
  type ColourFamily,
} from './recolourLibrary';

export { COLOUR_FAMILIES, type ColourFamily };

export type CollectionSlug = 'handbeaded' | 'crystal-lace' | 'collar-coat' | 'bridal';

export interface LocalizedText {
  en: string;
  ar: string;
}

export interface AbayaSizeSpec {
  code: string;
  label: string;
  number: string;
  lengthIn: string;
  lengthCm: string;
}

export const ABAYA_SIZES: AbayaSizeSpec[] = [
  { code: 'XS / 52', label: 'XS', number: '52', lengthIn: '52–53"', lengthCm: '132–135 cm' },
  { code: 'S / 54', label: 'S', number: '54', lengthIn: '53.5–54.5"', lengthCm: '136–138 cm' },
  { code: 'M / 56', label: 'M', number: '56', lengthIn: '54.5–56"', lengthCm: '139–142 cm' },
  { code: 'L / 58', label: 'L', number: '58', lengthIn: '56–57.5"', lengthCm: '142–146 cm' },
  { code: 'XL / 60', label: 'XL', number: '60', lengthIn: '57.5–59"', lengthCm: '146–150 cm' },
];

export interface FabricSwatchOption {
  name: string;
  hex: string;
  family: ColourFamily;
  /** CSS gradient override for multi-tone finishes such as Multi-Crystal */
  gradient?: string;
  /** Indices in product.images matching this photographed colourway; empty if made-to-order */
  matchingImageIndexes: number[];
  availability: 'photographed' | 'made-to-order';
}

export interface ProductCustomisationConfig {
  supportsCustomColour: boolean;
  embellishmentOptions: string[];
  sleeveOptions: string[];
  lengthOptions: string[];
}

export interface Product {
  slug: string;
  name: string;
  price: number;
  description: string;
  colour: string;
  highlight: string;
  shipping: string;
  returns: string;
  fabric: string;
  details: string[];
  category: CollectionSlug;
  badges: ('New' | 'Bestseller')[];
  images: string[];
  videoUrl?: string;
  videoPoster?: string;
  availability: 'Made to Order' | 'Ready for Atelier Dispatch';
  leadTimeNote: string;
  fabricSwatches: FabricSwatchOption[];
  customisation: ProductCustomisationConfig;
}

export interface Collection {
  slug: CollectionSlug;
  name: LocalizedText;
  arabicWord: string;
  tagline: LocalizedText;
  intro: LocalizedText;
  image: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  city: string;
}

export interface JournalStory {
  slug: string;
  image: string;
  category: LocalizedText;
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText[];
}

export interface RegionInfo {
  code: string;
  name: LocalizedText;
  dispatchNote: LocalizedText;
  defaultCurrency: CurrencyCode;
}

export type CurrencyCode =
  | 'USD'
  | 'AED'
  | 'SAR'
  | 'GBP'
  | 'EUR'
  | 'KWD'
  | 'QAR'
  | 'INR'
  | 'AUD';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: LocalizedText;
  /** Indicative reference rate relative to 1 USD */
  rateFromUSD: number;
  decimals: number;
}

export const CURRENCIES: CurrencyConfig[] = [
  {
    code: 'USD',
    symbol: '$',
    name: { en: 'US Dollar', ar: 'الدولار الأمريكي' },
    rateFromUSD: 1,
    decimals: 0,
  },
  {
    code: 'AED',
    symbol: 'AED ',
    name: { en: 'UAE Dirham', ar: 'الدرهم الإماراتي' },
    rateFromUSD: 3.67,
    decimals: 0,
  },
  {
    code: 'SAR',
    symbol: 'SAR ',
    name: { en: 'Saudi Riyal', ar: 'الريال السعودي' },
    rateFromUSD: 3.75,
    decimals: 0,
  },
  {
    code: 'GBP',
    symbol: '£',
    name: { en: 'British Pound', ar: 'الجنيه الإسترليني' },
    rateFromUSD: 0.79,
    decimals: 0,
  },
  {
    code: 'EUR',
    symbol: '€',
    name: { en: 'Euro', ar: 'اليورو' },
    rateFromUSD: 0.92,
    decimals: 0,
  },
  {
    code: 'KWD',
    symbol: 'KWD ',
    name: { en: 'Kuwaiti Dinar', ar: 'الدينار الكويتي' },
    rateFromUSD: 0.31,
    decimals: 0,
  },
  {
    code: 'QAR',
    symbol: 'QAR ',
    name: { en: 'Qatari Riyal', ar: 'الريال القطري' },
    rateFromUSD: 3.64,
    decimals: 0,
  },
  {
    code: 'INR',
    symbol: '₹',
    name: { en: 'Indian Rupee', ar: 'الروبية الهندية' },
    rateFromUSD: 84,
    decimals: 0,
  },
  {
    code: 'AUD',
    symbol: 'A$',
    name: { en: 'Australian Dollar', ar: 'الدولار الأسترالي' },
    rateFromUSD: 1.53,
    decimals: 0,
  },
];

export function getCurrencyConfig(code: CurrencyCode): CurrencyConfig {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export interface FabricGalleryItem {
  id: string;
  name: string;
  family: ColourFamily;
  hex: string;
  gradient?: string;
  fabricNote: LocalizedText;
  image: string;
  targetSlug: string;
}

const CDN_BASE = 'https://www.maisonashshifa.com/cdn/shop';

export const WHATSAPP_NUMBER = '918828154785';
export const WHATSAPP_DISPLAY = '+91 88281 54785';

export function buildWhatsAppUrl(message?: string, customNumber?: string): string {
  const num = (customNumber || WHATSAPP_NUMBER).replace(/[^\d]/g, '') || WHATSAPP_NUMBER;
  if (!message) return `https://wa.me/${num}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export const HERO_IMAGE = `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1800`;
export const BESPOKE_IMAGE = `${CDN_BASE}/collections/custom-bridal-abayas-6512717.png?v=1781120733&width=1800`;
export const SHOP_HERO_IMAGE = `${CDN_BASE}/collections/luxury-handbead-abayas-9741560.jpg?v=1781035337&width=1800`;
export const CRAFTSMANSHIP_MAIN_IMAGE = `${CDN_BASE}/files/thana-abaya-100-pure-silk-abaya-authentic-certified-swarovski-crystal-gemstones-6162412.png?v=1781035453&width=1200`;
export const CRAFTSMANSHIP_DETAIL_IMAGE = `${CDN_BASE}/files/haya-luxury-handbeaded-abaya-set-1045698.jpg?v=1786023427&width=700`;
export const STORY_ATELIER_IMAGE = `${CDN_BASE}/collections/luxury-handbead-abayas-9741560.jpg?v=1781035337&width=1200`;
export const STORY_DETAIL_IMAGE = `${CDN_BASE}/files/mahra-luxury-abaya-set-8774173.jpg?v=1794557773&width=1200`;

export const CRAFTSMANSHIP_GALLERY = [
  `${CDN_BASE}/files/haya-luxury-handbeaded-abaya-set-1045698.jpg?v=1786023427&width=900`,
  `${CDN_BASE}/files/shams-abaya-set-9436300.jpg?v=1781035451&width=900`,
  `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=900`,
];

export const SIGNATURE_SLUGS = [
  'yalwa-luxury-lace-abaya-set',
  'mahra-luxury-abaya-set',
  'thana-pure-silk-swarovski',
  'queen-mother-luxury-lace-abaya-set',
];

const NAMED_SWATCHES: Record<
  string,
  { hex: string; family: ColourFamily; gradient?: string }
> = Object.fromEntries(
  RECOLOUR_SHADE_LIBRARY.map((s) => [
    s.name,
    { hex: s.hex, family: s.family, gradient: s.gradient },
  ])
);

const PRIMARY_SHADE_ALIAS: Record<string, string> = {
  Noir: 'Black',
  Ivory: 'Pearl Ivory',
  Gold: 'Antique Gold',
  'Olive Green': 'Olive',
  Plum: 'Deep Plum',
  Brown: 'Mocha',
};

function makeCustomSwatches(
  primaryColour: string,
  madeToOrderNames: string[]
): FabricSwatchOption[] {
  const primaryMeta = NAMED_SWATCHES[primaryColour] ?? {
    hex: '#E8DCC8',
    family: 'Classic Neutrals' as ColourFamily,
  };
  const aliasEquivalent = PRIMARY_SHADE_ALIAS[primaryColour];
  const list: FabricSwatchOption[] = [
    {
      name: primaryColour,
      hex: primaryMeta.hex,
      family: primaryMeta.family,
      gradient: primaryMeta.gradient,
      matchingImageIndexes: [0],
      availability: 'photographed',
    },
  ];
  for (const name of madeToOrderNames) {
    if (name === primaryColour || (aliasEquivalent && name === aliasEquivalent)) continue;
    const meta = NAMED_SWATCHES[name];
    if (!meta) continue;
    list.push({
      name,
      hex: meta.hex,
      family: meta.family,
      gradient: meta.gradient,
      matchingImageIndexes: [], // No unrelated image is ever mapped as a fake colour photo
      availability: 'made-to-order',
    });
  }
  return list;
}

export const FULL_ATELIER_SHADES = [
  // Classic Neutrals
  'Black',
  'White',
  'Pearl Ivory',
  'Champagne',
  'Beige',
  'Cream',
  // Elegant Browns
  'Mocha',
  'Chocolate',
  // Green Collection
  'Emerald Green',
  'Forest Green',
  'Olive',
  'Sage Green',
  // Blue Collection
  'Royal Blue',
  'Navy Blue',
  'Sky Blue',
  'Teal',
  'Turquoise',
  // Red Collection
  'Burgundy',
  'Wine Red',
  'Ruby Red',
  'Terracotta',
  // Pink Collection
  'Dusty Pink',
  'Blush Pink',
  'Rose Pink',
  // Purple Collection
  'Mauve',
  'Lavender',
  'Lilac',
  'Deep Plum',
  // Metallic & Special Shades
  'Silver Grey',
  'Charcoal',
  'Antique Gold',
  'Copper',
];

/** Visual Fabric & Colour Exploration Showcase using only verified Maison Shamima CDN photography */
export const FABRIC_SWATCH_SHOWCASE: FabricGalleryItem[] = [
  {
    id: 'noir-nidha',
    name: 'Noir / Black Nidha Crepe',
    family: 'Classic Neutrals',
    hex: '#14120F',
    fabricNote: {
      en: 'Signature 280gsm opaque Nidha crepe with luminous crystal contrast.',
      ar: 'كريب ندى أسود فاخر بوزن 280 جم مع تباينٍ متألّق للكريستال.',
    },
    image: `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=900`,
    targetSlug: 'yalwa-luxury-lace-abaya-set',
  },
  {
    id: 'pearl-ivory',
    name: 'Ivory Silk & Crepe',
    family: 'Classic Neutrals',
    hex: '#F8F4EC',
    fabricNote: {
      en: 'Soft pearl-ivory silk and crepe finished for bridal & celebratory light.',
      ar: 'حريرٌ وكريب عاجي ناعم يناسب إشراقة الزفاف والمناسبات الراقية.',
    },
    image: `${CDN_BASE}/files/thana-abaya-100-pure-silk-abaya-authentic-certified-swarovski-crystal-gemstones-6162412.png?v=1781035453&width=900`,
    targetSlug: 'thana-pure-silk-swarovski',
  },
  {
    id: 'champagne-gold',
    name: 'Gold & Champagne Lace',
    family: 'Metallic & Special Shades',
    hex: '#C2A477',
    fabricNote: {
      en: 'Warm metallic threads and champagne crystals woven onto fine crepe.',
      ar: 'خيوطٌ معدنية دافئة وكريستال شامبين منسوجٌ على الكريب الناعم.',
    },
    image: `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=900`,
    targetSlug: 'saa-gold-lace-luxury-abaya-set',
  },
  {
    id: 'olive-plisse',
    name: 'Olive Green Plissé',
    family: 'Green Collection',
    hex: '#5E6850',
    fabricNote: {
      en: 'Architectural pleated plissé weave in deep botanical olive.',
      ar: 'نسيج بليسيه بكسرات معمارية بدرجة الزيتوني الهادئ.',
    },
    image: `${CDN_BASE}/files/green-plisse-balloon-sleeve-abaya-4360217.png?v=1781035448&width=900`,
    targetSlug: 'olive-aura-plisse-balloon-sleeve-abaya',
  },
  {
    id: 'sage-crystal',
    name: 'Sage Green Atelier Shade',
    family: 'Green Collection',
    hex: '#889982',
    fabricNote: {
      en: 'Bespoke sage crepe illuminated with delicate tonal hand-beading.',
      ar: 'درجة الميرمية المخصّصة مزدانةٌ بتطريزٍ يدوي متناغم.',
    },
    image: `${CDN_BASE}/files/qamar-in-sage-green-set-8840578.png?v=1781035461&width=900`,
    targetSlug: 'haya-handbeaded-abaya-set',
  },
  {
    id: 'royal-blue-crystal',
    name: 'Royal Blue Atelier Shade',
    family: 'Blue Collection',
    hex: '#1F3F7A',
    fabricNote: {
      en: 'Rich midnight-to-royal sapphire tones available through custom shade commissions.',
      ar: 'درجات الأزرق الملكي العميق المتوفرة ضمن طلبات الألوان الخاصّة.',
    },
    image: `${CDN_BASE}/files/qamar-in-blue-crystal-set-8256493.png?v=1781035458&width=900`,
    targetSlug: 'mahra-luxury-abaya-set',
  },
  {
    id: 'rose-blush-silk',
    name: 'Rose & Coral Silk Tone',
    family: 'Pink Collection',
    hex: '#C9959A',
    fabricNote: {
      en: 'Warm rose hues tailored to personal skin tone and evening settings.',
      ar: 'تدرّجات وردية دافئة تُختار لتنسجم مع بشرتكِ وأجواء السهرة.',
    },
    image: `${CDN_BASE}/files/qamar-peach-coral-luxury-abaya-set-8959314.png?v=1783371678&width=900`,
    targetSlug: 'queen-mother-luxury-lace-abaya-set',
  },
  {
    id: 'pure-white-bridal',
    name: 'Pure White Lace',
    family: 'Classic Neutrals',
    hex: '#FFFFFF',
    fabricNote: {
      en: 'Luminous gauze-weight crystal lace tailored for nikkah and walimah.',
      ar: 'دانتيل كريستالي أبيض مضيء مصمّم لعقد القران والوليمة.',
    },
    image: `${CDN_BASE}/files/nana-lace-abaya-set-4594067.png?v=1781035456&width=900`,
    targetSlug: 'nana-dainty-luxury-lace-abaya-set',
  },
];

export const COLLECTIONS: Collection[] = [
  {
    slug: 'handbeaded',
    name: { en: 'Handbeaded Abayas', ar: 'عبايات مطرّزة يدويًا' },
    arabicWord: 'لُؤلُؤ',
    tagline: {
      en: 'Korean & Japanese crystals, hand-placed by artisans',
      ar: 'كريستال كوري وياباني يُثبَّت باليد',
    },
    intro: {
      en: 'Light gathered stone by stone. Each abaya in this edit is defined by beadwork placed by hand, so every piece carries a quiet individuality.',
      ar: 'ضوءٌ يُجمَع حجرًا بعد حجر. تتميّز كل عباءة هنا بتطريزٍ يُثبَّت باليد، فتحمل كل قطعة فرادتها الهادئة.',
    },
    image: `${CDN_BASE}/collections/luxury-handbead-abayas-9741560.jpg?v=1781035337&width=1200`,
  },
  {
    slug: 'crystal-lace',
    name: { en: 'Crystal Lace', ar: 'الدانتيل الكريستالي' },
    arabicWord: 'دَانتيل',
    tagline: {
      en: 'Delicate lace adorned with hand-placed crystals',
      ar: 'دانتيل رقيق تزيّنه حبات كريستال مثبّتة يدويًا',
    },
    intro: {
      en: 'Romance rendered in lace. Fine panels and trims are illuminated with hand-stoning for a softly luminous silhouette.',
      ar: 'رومانسيةٌ منسوجة بالدانتيل. ألواح وحواف رقيقة تضيئها أحجار مثبّتة يدويًا لتمنح القوام إشراقة ناعمة.',
    },
    image: `${CDN_BASE}/collections/crystal-lace-abaya-5613493.png?v=1781035334&width=1200`,
  },
  {
    slug: 'collar-coat',
    name: { en: 'Collar & Coat', ar: 'الياقة والمعطف' },
    arabicWord: 'مِعطَف',
    tagline: {
      en: 'Structured silhouettes for the professional Muslim woman',
      ar: 'تصاميم منظّمة للمرأة المسلمة العملية',
    },
    intro: {
      en: 'Architecture in cloth. Clean collars, plissé texture and considered lines for days that move from the office to the occasion.',
      ar: 'عمارةٌ من القماش. ياقات أنيقة وملمس بليسيه وخطوط مدروسة لأيامٍ تنتقل من العمل إلى المناسبة.',
    },
    image: `${CDN_BASE}/collections/collar-and-coat-abayas-7392727.png?v=1781035339&width=1200`,
  },
  {
    slug: 'bridal',
    name: { en: 'Bridal Couture', ar: 'أزياء العروس' },
    arabicWord: 'عِرُوس',
    tagline: {
      en: 'Fully customisable bridal abayas for nikkah & walimah',
      ar: 'عبايات زفاف قابلة للتخصيص بالكامل للنكاح والوليمة',
    },
    intro: {
      en: 'For the most remembered day. Sweeping cape and Al Kimba abaya silhouettes in crystal lace, shaped around your colour and your vision.',
      ar: 'ليومٍ لا يُنسى. قصّات الكيب والكمبة الواسعة بالدانتيل الكريستالي، تُصاغ حول لونكِ ورؤيتكِ.',
    },
    image: `${CDN_BASE}/collections/custom-bridal-abayas-6512717.png?v=1781120733&width=1200`,
  },
];

export const COUTURE_CHAPTERS: {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  to: string;
  image: string;
}[] = [
  {
    id: 'signature-abayas',
    title: { en: 'Signature Abayas', ar: 'العبايات المميّزة' },
    subtitle: {
      en: 'Floating Nidha crepe and silk abayas refined with hand-placed crystals.',
      ar: 'عبايات من الكريب الفاخر والحرير مزدانة بالكريستال المثبّت يدويًا.',
    },
    to: '/collections/handbeaded',
    image: `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=1200`,
  },
  {
    id: 'crystal-lace-abayas',
    title: { en: 'Crystal Lace Abayas', ar: 'عبايات الدانتيل الكريستالي' },
    subtitle: {
      en: 'Delicate lace abayas illuminated with hand-stoned crystals and luminous panels.',
      ar: 'عبايات دانتيل رقيقة تضيئها أحجار الكريستال المثبّتة يدويًا.',
    },
    to: '/collections/crystal-lace',
    image: `${CDN_BASE}/files/qamar-in-blue-crystal-set-8256493.png?v=1781035458&width=1200`,
  },
  {
    id: 'collar-coat-abayas',
    title: { en: 'Tailored Coat Abayas', ar: 'عبايات الياقة والمعطف' },
    subtitle: {
      en: 'Architectural plissé and crisp collar abayas shaped for refined daily elegance.',
      ar: 'عبايات بليسيه وياقات منظّمة مصمّمة لحضور يومي راقٍ ومهيب.',
    },
    to: '/collections/collar-coat',
    image: `${CDN_BASE}/collections/collar-and-coat-abayas-7392727.png?v=1781035339&width=1200`,
  },
  {
    id: 'bridal-couture',
    title: { en: 'Bridal Couture Abayas', ar: 'عبايات الزفاف الراقية' },
    subtitle: {
      en: 'Three-piece nikkah, walimah and ceremonial cape abayas tailored to your shade.',
      ar: 'أطقم عبايات من ثلاث قطع للنكاح والوليمة والمناسبات حسب لونكِ المفضّل.',
    },
    to: '/collections/bridal',
    image: `${CDN_BASE}/files/al-kimbafarasher-walimahnikkah-bridal-abaya-set-7220919.png?v=1781035449&width=1200`,
  },
  {
    id: 'signature-embellishments',
    title: { en: 'Signature Embellishments', ar: 'الزخارف المميّزة' },
    subtitle: {
      en: 'Certified Swarovski crystals, Japanese seed beads and metallic gold lacework.',
      ar: 'أحجار سواروفسكي المعتمدة والخرز الياباني والدانتيل الذهبي الفاخر.',
    },
    to: '/craftsmanship',
    image: `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=1200`,
  },
  {
    id: 'bespoke-creations',
    title: { en: 'Bespoke Abaya Commissions', ar: 'تفصيل العبايات الخاص' },
    subtitle: {
      en: 'Custom colourways, crystal placements and personalised abaya measurements.',
      ar: 'تخصيص الألوان ومواضع الكريستال وقياسات العباءة بما يلائم ذوقكِ.',
    },
    to: '/bespoke',
    image: `${CDN_BASE}/files/qamar-peach-coral-luxury-abaya-set-8959314.png?v=1783371678&width=1200`,
  },
];

export const PRODUCTS: Product[] = [
  {
    slug: 'yalwa-luxury-lace-abaya-set',
    name: 'Yalwa Luxury Lace Abaya Set',
    price: 557,
    description:
      'The Yalwa is our signature lace abaya — sweeping crystal lace panels frame the front and sleeves, hand-stoned with Korean crystals for a luminous effect. Available as a full three-piece set.',
    colour: 'Noir',
    highlight: 'Full crystal lace panel with hand-placed Korean crystals',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Premium Nidha crepe with lace overlay and inner under-abaya',
    details: [
      'Hand-placed Korean crystal embellishment',
      'Three-piece set: abaya, under-abaya, hijab',
      'Premium Nidha crepe, 280gsm',
      'Full inner lining',
      '140 options available — custom colour & size',
    ],
    category: 'handbeaded',
    badges: ['New', 'Bestseller'],
    images: [
      `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=1200`,
      `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=1200`,
    ],
    videoUrl: '/assets/aistudio/snapgram.io_d8lthrkenh93_7115b4f6.mp4',
    videoPoster: '/assets/video-posters/noir-yalwa-lace.jpg',
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days · Custom colour & size supported',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Original Clear Korean Crystals',
        'Tonal / Champagne Crystals',
        'Minimal Border Crystal Placement',
      ],
      sleeveOptions: ['Original Wide Lace Sleeve', 'Slightly Tapered Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'mahra-luxury-abaya-set',
    name: 'Mahra Luxury Abaya Set',
    price: 397,
    description:
      'The Mahra is an everyday luxury — a floating abaya with delicate crystal beading along the sleeves and neckline. Lightweight enough for daily wear, beautiful enough for any occasion.',
    colour: 'Noir',
    highlight: 'Hand-beaded crystal motif along sleeves and neckline',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Lightweight Nidha crepe with silk inner',
    details: [
      'Hand-placed crystals on sleeves and neckline',
      'Lightweight Nidha crepe, 240gsm',
      'Silk inner lining',
      'Open-front drape style',
      '133 options — custom colour & size',
    ],
    category: 'handbeaded',
    badges: ['Bestseller'],
    images: [
      `${CDN_BASE}/files/mahra-luxury-abaya-set-8774173.jpg?v=1794557773&width=1200`,
      `${CDN_BASE}/files/haya-luxury-handbeaded-abaya-set-1045698.jpg?v=1786023427&width=1200`,
      `${CDN_BASE}/files/huda-three-piece-luxury-abaya-set-3603820.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/shams-abaya-set-9436300.jpg?v=1781035451&width=1200`,
    ],
    videoUrl: '/assets/aistudio/snapgram.io_z2q7qqe3kdpy_d182b03a.mp4',
    videoPoster: '/assets/video-posters/olive-amber-trim.jpg',
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Original Sleeve & Neckline Beading',
        'Subtle Tone-on-Tone Crystal',
      ],
      sleeveOptions: ['Open Flowing Sleeve', 'Discreet Inner Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'haya-handbeaded-abaya-set',
    name: 'Haya Handbeaded Abaya Set',
    price: 429,
    description:
      'The Haya is a new arrival that immediately became a studio favourite. Japanese crystals cascade from shoulder to cuff like rainfall, creating a piece that moves as beautifully as it stands still.',
    colour: 'Ivory',
    highlight: 'Japanese crystal beadwork cascading from shoulder to cuff',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Crepe-de-chine with satin under-abaya',
    details: [
      'Hand-placed Japanese crystal beadwork',
      'Cascading shoulder-to-cuff embellishment',
      'Crepe-de-chine, 260gsm',
      'Included satin inner under-abaya',
      '133 options — custom colour & size',
    ],
    category: 'handbeaded',
    badges: ['New'],
    images: [
      `${CDN_BASE}/files/haya-luxury-handbeaded-abaya-set-1045698.jpg?v=1786023427&width=1200`,
      `${CDN_BASE}/files/mahra-luxury-abaya-set-8774173.jpg?v=1794557773&width=1200`,
      `${CDN_BASE}/files/huda-three-piece-luxury-abaya-set-3603820.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/qamar-peach-coral-luxury-abaya-set-8959314.png?v=1783371678&width=1200`,
    ],
    videoUrl: '/assets/aistudio/snapgram.io_faf1atwsjzex_5ce18ac7.mp4',
    videoPoster: '/assets/video-posters/cuff-shade-showcase.jpg',
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Cascading Japanese Crystal Waterfall',
        'Champagne-Gold Seed Beads',
      ],
      sleeveOptions: ['Standard Draped Shoulder Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'dhahab-gold-luxury-abaya-set',
    name: 'Dhahab Gold Luxury Abaya Set',
    price: 357,
    description:
      'The Dhahab (meaning "gold" in Arabic) is a celebration of metallic opulence. Gold crystals and beads are hand-placed across the abaya, catching every light source for a radiant, luminous effect.',
    colour: 'Gold',
    highlight: 'Gold crystal and bead embellishment throughout',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Luxe Nidha crepe with silk lining',
    details: [
      'Gold crystal hand embellishment',
      'Luxe Nidha crepe, 280gsm',
      'Silk inner lining',
      'Wide sleeve opening',
      '112 options — custom colour & size',
    ],
    category: 'handbeaded',
    badges: [],
    images: [
      `${CDN_BASE}/files/dhahab-gold-abaya-set-8068358.png?v=1781035451&width=1200`,
      `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/shams-abaya-set-9436300.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/malika-abaya-set-4778111.png?v=1781035457&width=1200`,
    ],
    videoUrl: '/assets/aistudio/snapgram.io_hu7smehyjy9s_02c5e8f0.mp4',
    videoPoster: '/assets/video-posters/noir-gold-artisanal.jpg',
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Gold', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Gold Metallic Crystals', 'Champagne Satin Beads'],
      sleeveOptions: ['Signature Wide Sleeve Opening'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'shams-rainbow-crystal-abaya-set',
    name: 'Shams Rainbow Crystal Abaya Set',
    price: 357,
    description:
      'The Shams abaya is a prism of colour — multi-tone rainbow crystals scatter across the fabric, shifting from warm golds to cool silvers and iridescent pinks as you move through light.',
    colour: 'Multi-Crystal',
    highlight: 'Multi-tone rainbow crystal hand embellishment',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Lightweight Nidha crepe with inner lining',
    details: [
      'Multi-tone rainbow crystal embellishment',
      'Hand-placed iridescent crystals',
      'Lightweight Nidha crepe',
      'Inner lining included',
      '77 options — custom colour & size',
    ],
    category: 'handbeaded',
    badges: [],
    images: [
      `${CDN_BASE}/files/shams-abaya-set-9436300.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/dhahab-gold-abaya-set-8068358.png?v=1781035451&width=1200`,
      `${CDN_BASE}/files/qamar-in-blue-crystal-set-8256493.png?v=1781035458&width=1200`,
      `${CDN_BASE}/files/qamar-peach-coral-luxury-abaya-set-8959314.png?v=1783371678&width=1200`,
    ],
    videoUrl: '/assets/aistudio/snapgram.io_3qeqsdxzimze_f9bbe51b.mp4',
    videoPoster: '/assets/video-posters/emerald-crystal-collar.jpg',
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Multi-Crystal', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Iridescent Multi-Tone Crystals',
        'Muted Rose & Gold Prism',
      ],
      sleeveOptions: ['Standard Fluid Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'thana-pure-silk-swarovski',
    name: 'Thana Pure Silk Abaya — Swarovski Crystal',
    price: 897,
    description:
      'The Thana is our most prestigious creation — 100% pure silk paired with authentic, certified Swarovski crystal gemstones, hand-placed by our master artisans. A piece that will outlive trends.',
    colour: 'Ivory',
    highlight: 'Authentic certified Swarovski crystal gemstones, hand-placed',
    shipping: 'Complimentary express worldwide shipping. Dispatched within 14–21 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: '100% pure silk',
    details: [
      'Authentic certified Swarovski crystal gemstones',
      '100% pure silk',
      'Full silk inner lining',
      'Hand-finished seams',
      '7 made-to-order options',
    ],
    category: 'handbeaded',
    badges: ['Bestseller'],
    images: [
      `${CDN_BASE}/files/thana-abaya-100-pure-silk-abaya-authentic-certified-swarovski-crystal-gemstones-6162412.png?v=1781035453&width=1200`,
      `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=1200`,
      `${CDN_BASE}/files/mahra-luxury-abaya-set-8774173.jpg?v=1794557773&width=1200`,
      `${CDN_BASE}/files/queen-mother-luxury-lace-abaya-set-farasher-style-cut-bridal-collection-5328037.png?v=1781161986&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Master atelier piece · Express dispatch in 14–21 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Certified Swarovski Crystal Gemstones'],
      sleeveOptions: ['Signature Pure Silk Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Personalised Length Measurement'],
    },
  },
  {
    slug: 'queen-mother-luxury-lace-abaya-set',
    name: 'Queen Mother Luxury Lace Abaya Set',
    price: 376,
    description:
      'The Queen Mother is the piece that defines our Crystal Lace collection. Sweeping lace panels are individually hand-stoned with crystals, available as a three-piece set for nikkah and walimah.',
    colour: 'Ivory',
    highlight: 'Full crystal lace panels, hand-stoned in any colour',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Crystal lace overlay on premium crepe, inner under-abaya included',
    details: [
      'Hand-stoned crystal lace panels',
      'Three-piece set: abaya, under-abaya, hijab',
      'Premium crepe base, 280gsm',
      'Fully customisable colour',
      '161 options — custom colour & size',
    ],
    category: 'crystal-lace',
    badges: ['Bestseller'],
    images: [
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=1200`,
      `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=1200`,
      `${CDN_BASE}/files/nana-lace-abaya-set-4594067.png?v=1781035456&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days · Customisable colourway',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Signature Hand-Stoned Crystal Lace',
        'Champagne / Gold Tinted Lace Trim',
      ],
      sleeveOptions: ['Classic Straight Lace Sleeve', 'Soft Bell Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'hind-dainty-lace-abaya-set',
    name: 'Hind Dainty Lace Abaya Set',
    price: 356,
    description:
      'The Hind is a softer, more delicate take on our crystal lace style — dainty lace trim adorns the front panel and sleeves with restrained, careful hand-stoning for a romantic, airy look.',
    colour: 'Ivory',
    highlight: 'Dainty crystal lace trim with delicate hand-stoning',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Lightweight crepe with lace panel and inner under-abaya',
    details: [
      'Dainty crystal lace trim',
      'Delicate hand-stoning',
      'Lightweight crepe, 240gsm',
      'Included inner under-abaya',
      '161 options — custom colour & size',
    ],
    category: 'crystal-lace',
    badges: ['New'],
    images: [
      `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/nana-lace-abaya-set-4594067.png?v=1781035456&width=1200`,
      `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=1200`,
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Dainty Hand-Stoned Lace Trim', 'Minimal Seed Crystal'],
      sleeveOptions: ['Airy Straight Lace Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'saa-gold-lace-luxury-abaya-set',
    name: "Sa'a Gold Lace Luxury Abaya Set",
    price: 407,
    description:
      'The Sa\'a (meaning "hour" in Arabic, as each is hand-finished) features our richest gold lace — metallic crystal accents catch light from every angle, making it ideal for evening and celebratory occasions.',
    colour: 'Gold',
    highlight: 'Gold crystal lace embellishment throughout with metallic accents',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Premium crepe with gold lace overlay and silk inner',
    details: [
      'Gold crystal lace embellishment',
      'Metallic crystal accents',
      'Premium crepe, 280gsm',
      'Silk inner lining',
      '105 options — custom colour & size',
    ],
    category: 'crystal-lace',
    badges: [],
    images: [
      `${CDN_BASE}/files/saa-gold-lace-luxury-abaya-set-9520381.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/dhahab-gold-abaya-set-8068358.png?v=1781035451&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/yalwa-luxury-lace-abaya-set-7906946.jpg?v=1794557774&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days',
    fabricSwatches: makeCustomSwatches('Gold', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Rich Metallic Gold Lace & Crystals'],
      sleeveOptions: ['Flared Gold Lace Cuff', 'Classic Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'nana-dainty-luxury-lace-abaya-set',
    name: 'Nana Dainty Luxury Lace Abaya Set',
    price: 356,
    description:
      'The Nana is an ethereal bridal and occasion piece — fine crystal lace floats over a crepe base, with seed crystals scattered like morning light. Available as a full three-piece set.',
    colour: 'White',
    highlight: 'Fine crystal lace with seed crystal detailing',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Gauze-weight lace with crepe base and inner under-abaya',
    details: [
      'Fine crystal lace overlay',
      'Seed crystal hand detailing',
      'Gauze-weight outer, crepe base',
      'Three-piece set included',
      '133 options — custom colour & size',
    ],
    category: 'crystal-lace',
    badges: [],
    images: [
      `${CDN_BASE}/files/nana-lace-abaya-set-4594067.png?v=1781035456&width=1200`,
      `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/inner-slip-dress-short-hand-with-nada-abaya-fabric-2495908.png?v=1781035456&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days',
    fabricSwatches: makeCustomSwatches('White', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Fine Seed Crystal Lace', 'Pearl & Crystal Accent'],
      sleeveOptions: ['Gauze-Weight Draped Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'olive-aura-plisse-balloon-sleeve-abaya',
    name: 'Olive Aura Plissé Balloon Sleeve Abaya',
    price: 326,
    description:
      'The Olive Aura brings sculptural drama to everyday modest wear. Plissé-woven crepe creates a rich textured surface while the structured balloon sleeves and collar command presence without ornamentation.',
    colour: 'Olive Green',
    highlight: 'Plissé fabric texture with structured collar detail',
    shipping: 'Complimentary worldwide shipping. Dispatched within 3–5 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Plissé-woven crepe with structured inner',
    details: [
      'Plissé textured fabric',
      'Structured balloon sleeves',
      'Stand collar',
      'Lightweight for year-round wear',
      '7 options — custom colour & size',
    ],
    category: 'collar-coat',
    badges: ['New'],
    images: [
      `${CDN_BASE}/files/green-plisse-balloon-sleeve-abaya-4360217.png?v=1781035448&width=1200`,
      `${CDN_BASE}/files/loujain-collar-abaya-set-5213298.png?v=1781035456&width=1200`,
      `${CDN_BASE}/files/rahma-pleated-luxury-abaya-set-8067857.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/laylat-luxury-open-abaya-set-6307359.png?v=1783371677&width=1200`,
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 3–5 business days',
    fabricSwatches: makeCustomSwatches('Olive Green', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Pure Tailored Plissé (No Crystal)'],
      sleeveOptions: ['Signature Structured Balloon Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'loujain-collar-luxury-abaya-set',
    name: 'Loujain Collar Luxury Abaya Set',
    price: 217,
    description:
      "The Loujain is the professional Muslim woman's essential — a sharp, structured collar abaya that moves effortlessly from boardroom to occasion with restrained, elegant styling.",
    colour: 'Noir',
    highlight: 'Clean collar embroidery with minimal crystal detail',
    shipping: 'Complimentary worldwide shipping. Dispatched within 3–5 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Structured crepe with collar interlining',
    details: [
      'Structured collar with interlining',
      'Minimal crystal detail',
      'Button-front or open styling',
      'Structured crepe, 300gsm',
      '105 options — custom colour & size',
    ],
    category: 'collar-coat',
    badges: [],
    images: [
      `${CDN_BASE}/files/loujain-collar-abaya-set-5213298.png?v=1781035456&width=1200`,
      `${CDN_BASE}/files/green-plisse-balloon-sleeve-abaya-4360217.png?v=1781035448&width=1200`,
      `${CDN_BASE}/files/laylat-luxury-open-abaya-set-6307359.png?v=1783371677&width=1200`,
      `${CDN_BASE}/files/rahma-pleated-luxury-abaya-set-8067857.png?v=1783371676&width=1200`,
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 3–5 business days',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Minimal Collar Embroidery', 'Unadorned Tailored Collar'],
      sleeveOptions: ['Tailored Shirt Cuff', 'Open Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'rahma-pleated-luxury-abaya-set',
    name: 'Rahma Pleated Luxury Abaya Set',
    price: 297,
    description:
      'The Rahma features architectural pleating across the front panel — a modern, structural take on abaya design that elevates everyday abaya dressing into a considered couture statement.',
    colour: 'Ivory',
    highlight: 'Pleated front panel with crystal accent along collar',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Pleated Nidha crepe with silk lining',
    details: [
      'Architectural front pleating',
      'Crystal collar accent',
      'Pleated Nidha crepe',
      'Silk inner lining',
      '133 options — custom colour & size',
    ],
    category: 'collar-coat',
    badges: [],
    images: [
      `${CDN_BASE}/files/rahma-pleated-luxury-abaya-set-8067857.png?v=1783371676&width=1200`,
      `${CDN_BASE}/files/loujain-collar-abaya-set-5213298.png?v=1781035456&width=1200`,
      `${CDN_BASE}/files/green-plisse-balloon-sleeve-abaya-4360217.png?v=1781035448&width=1200`,
      `${CDN_BASE}/files/laylat-luxury-open-abaya-set-6307359.png?v=1783371677&width=1200`,
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: ['Crystal Accent Along Collar', 'Tonal Pleated Minimal'],
      sleeveOptions: ['Architectural Coat Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'al-kimba-bridal-abaya-set',
    name: 'Al Kimba Bridal Abaya Set',
    price: 356,
    description:
      'The Al Kimba is a walimah and nikkah statement — a signature flowing winged abaya silhouette draped in full crystal lace, hand-stoned to your chosen colour. Fully customisable for your wedding day vision.',
    colour: 'White',
    highlight: 'Full crystal lace bridal embellishment — Al Kimba winged abaya style',
    shipping: 'Complimentary worldwide shipping. Bridal production: at least 4 weeks plus delivery.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Luxury crepe with crystal lace and inner under-abaya',
    details: [
      'Full crystal lace hand embellishment',
      'Al Kimba flowing abaya silhouette',
      'Three-piece bridal abaya set',
      'Luxury crepe with inner under-abaya',
      '14 bespoke options — your colour, your crystal',
    ],
    category: 'bridal',
    badges: [],
    images: [
      `${CDN_BASE}/files/al-kimbafarasher-walimahnikkah-bridal-abaya-set-7220919.png?v=1781035449&width=1200`,
      `${CDN_BASE}/files/queen-mother-luxury-lace-abaya-set-farasher-style-cut-bridal-collection-5328037.png?v=1781161986&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/hind-lace-abaya-set-2776450.png?v=1781035461&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Bridal production: at least 4 weeks plus delivery',
    fabricSwatches: makeCustomSwatches('White', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Full Bridal Crystal Lace',
        'Champagne / Ivory Pearl Accenting',
      ],
      sleeveOptions: ['Al Kimba Flowing Abaya Silhouette'],
      lengthOptions: ['Bridal Floor Length', 'Custom Heel Allowance'],
    },
  },
  {
    slug: 'queen-mother-bridal-abaya-set',
    name: 'Queen Mother Winged Bridal Abaya Set',
    price: 457,
    description:
      'The Queen Mother Winged Bridal Abaya is the crown jewel of our bridal collection — a dramatic wide-winged abaya silhouette in full crystal lace, available as a complete three-piece abaya set for your nikkah or walimah.',
    colour: 'Ivory',
    highlight: 'Wide-winged crystal lace silhouette — full three-piece bridal abaya set',
    shipping: 'Complimentary worldwide shipping. Bridal production: at least 4 weeks plus delivery.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Crystal lace on premium crepe, full inner lining',
    details: [
      'Wide-winged abaya silhouette',
      'Full crystal lace hand embellishment',
      'Three-piece bridal set: abaya, under-abaya, hijab',
      'Premium crepe base with silk inner',
      '161 bespoke options — your colour, your crystal',
    ],
    category: 'bridal',
    badges: ['New', 'Bestseller'],
    images: [
      `${CDN_BASE}/files/queen-mother-luxury-lace-abaya-set-farasher-style-cut-bridal-collection-5328037.png?v=1781161986&width=1200`,
      `${CDN_BASE}/files/al-kimbafarasher-walimahnikkah-bridal-abaya-set-7220919.png?v=1781035449&width=1200`,
      `${CDN_BASE}/files/queen-mother-lace-abaya-set-8342864.jpg?v=1781035451&width=1200`,
      `${CDN_BASE}/files/thana-abaya-100-pure-silk-abaya-authentic-certified-swarovski-crystal-gemstones-6162412.png?v=1781035453&width=1200`,
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Bridal production: at least 4 weeks plus delivery',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Full Winged Crystal Lace',
        'Ivory Silk & Gold Crystal Blend',
      ],
      sleeveOptions: ['Dramatic Wide-Winged Abaya Sleeve'],
      lengthOptions: ['Bridal Floor Length', 'Custom Heel Allowance'],
    },
  },
  {
    slug: 'jawhara-scalloped-pearl-capelet-abaya',
    name: 'Jawhara Scalloped Pearl Capelet Abaya',
    price: 690,
    description:
      'Sculpted in luminous pearl-ivory duchess satin, the Jawhara frames the shoulders in a scalloped crystal-and-pearl embroidered capelet with a beaded high collar and tailored cuffs for nikkah or formal receptions.',
    colour: 'Pearl Ivory',
    highlight: 'Scalloped silver-pearl beaded capelet over structured duchess satin abaya',
    shipping: 'Complimentary express worldwide shipping. Dispatched within 10–14 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Pearl-ivory duchess satin with hand-beaded tulle capelet and silk lining',
    details: [
      'Scalloped baroque crystal & pearl capelet',
      'High hand-beaded modest stand collar',
      'Duchess satin flared abaya silhouette',
      'Full silk inner lining & matched hijab',
      'Bespoke sizing & custom colour options',
    ],
    category: 'bridal',
    badges: ['New'],
    images: [
      '/assets/products/jawhara-ivory-capelet-gown.jpg',
      '/assets/products/aliyah-cathedral-chevron-cape-gown.jpg',
      '/assets/products/safiya-pearl-drape-capelet-gown.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 10–14 business days · Custom bridal sizing',
    fabricSwatches: makeCustomSwatches('Pearl Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Silver Crystal & Pearl Scallop',
        'Champagne Gold Pearl Scallop',
      ],
      sleeveOptions: ['Structured Satin Sleeve', 'Subtle Beaded Cuff'],
      lengthOptions: ['Bridal Floor Length', 'Custom Heel Allowance'],
    },
  },
  {
    slug: 'nura-crystal-leaf-bridal-cloak-set',
    name: 'Nura Crystal-Leaf Bridal Cloak Abaya Set',
    price: 740,
    description:
      'An ethereal bridal abaya ensemble uniting an opaque ivory crepe under-abaya with a floor-sweeping botanical crystal-leaf embroidered tulle cloak and coordinating draped shayla.',
    colour: 'Ivory',
    highlight: 'Botanical crystal-leaf tulle bridal cloak abaya with matching draped shayla',
    shipping: 'Complimentary express worldwide shipping. Bridal atelier lead time 14–21 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Botanical crystal-sequin tulle over opaque ivory silk-crepe under-abaya',
    details: [
      'Botanical crystal-leaf embroidered tulle overlay',
      'Includes matching crystal-bordered shayla & hijab',
      'Opaque luxury crepe under-abaya',
      'Sweeping cathedral abaya train drape',
      'Available in White, Ivory & custom shades',
    ],
    category: 'bridal',
    badges: ['New'],
    images: [
      '/assets/products/nura-crystal-veil-bridal-abaya.jpg',
      '/assets/products/yasmin-blossom-cape-gown.jpg',
      '/assets/products/maryam-floral-lace-cape-abaya.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Bridal atelier piece · Express dispatch in 14–21 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Ivory Botanical Crystal Leaf',
        'Soft Pearl & Iridescent Leaf',
      ],
      sleeveOptions: ['Sheer Tulle Cape Overlay', 'Extended Sleeve Train'],
      lengthOptions: ['Cathedral Train Length', 'Floor Length (No Train)'],
    },
  },
  {
    slug: 'safiya-draped-pearl-capelet-abaya',
    name: 'Safiya Draped-Pearl Bridal Capelet Abaya',
    price: 620,
    description:
      'Delicate hand-strung pearl garlands drape across a sheer scalloped capelet over fluid ivory crepe, finished with embroidered cuffs and a high crystalline collar.',
    colour: 'White',
    highlight: 'Multi-tier draped pearl & crystal swag capelet with beaded cuffs',
    shipping: 'Complimentary worldwide shipping. Dispatched within 10–14 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Fluid bridal crepe with hand-beaded tulle capelet and silk lining',
    details: [
      'Multi-tier draped pearl swag embroidery',
      'Embroidered bishop cuffs & stand collar',
      'Fluid pleated crepe abaya drape',
      'Three-piece modest bridal abaya set',
      'Custom colour & length tailoring',
    ],
    category: 'bridal',
    badges: ['New'],
    images: [
      '/assets/products/safiya-pearl-drape-capelet-gown.jpg',
      '/assets/products/jawhara-ivory-capelet-gown.jpg',
      '/assets/products/aliyah-cathedral-chevron-cape-gown.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 10–14 business days',
    fabricSwatches: makeCustomSwatches('White', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Pure White Pearl & Silver Swag',
        'Warm Champagne Pearl Swag',
      ],
      sleeveOptions: ['Bishop Sleeve with Beaded Cuff'],
      lengthOptions: ['Bridal Floor Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'samira-midnight-cowl-cape-abaya',
    name: 'Samira Midnight Cowl-Cape Couture Abaya',
    price: 540,
    description:
      'Designed in deep midnight obsidian, the Samira pairs a softly draped chiffon cowl capelet with a contoured hand-beaded waistline, bishop sleeves, and beaded high collar.',
    colour: 'Noir',
    highlight: 'Draped chiffon cowl capelet with hand-beaded front panel & collar',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Couture silk chiffon over satin inner lining with jet-black glass beadwork',
    details: [
      'Sculpted draped cowl capelet',
      'Hand-beaded noir crystal yoke & collar',
      'Full bishop sleeves with beaded cuffs',
      'Opaque satin-lined flared abaya drape',
      'Custom colour & size tailoring available',
    ],
    category: 'handbeaded',
    badges: ['New'],
    images: [
      '/assets/products/samira-noir-cowl-beaded-gown.jpg',
      '/assets/products/zaynab-noir-beaded-capelet-1.jpg',
      '/assets/products/soraya-noir-pearl-open-cape-abaya.jpg',
    ],
    videoUrl: '/assets/aistudio/snapgram.io_66y2n3tca3dk_4268da26.mp4',
    videoPoster: '/assets/video-posters/noir-crystal-spine.jpg',
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days · Custom colour & size',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Obsidian Jet-Black Crystal & Sequins',
        'Antique Bronze & Charcoal Beadwork',
      ],
      sleeveOptions: ['Bishop Sleeve with Beaded Cuff', 'Slim Tailored Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'soraya-cascading-pearl-open-cape',
    name: 'Soraya Cascading-Pearl Open Cape Abaya',
    price: 565,
    description:
      'Richly encrusted with tonal obsidian pearls, micro-sequins, and organic swirl beadwork across both the structured cape shoulders and pleated inner abaya panel.',
    colour: 'Noir',
    highlight: 'Tonal obsidian pearl & swirl sequin open-cape abaya composition',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Double-layer Korean Nidha crepe & sheer chiffon cape with satin lining',
    details: [
      'Hand-placed matte noir pearls & sequins',
      'Split open cape sleeves over beaded inner under-abaya',
      'High embellished modest collar',
      'Included coordinated chiffon hijab',
      'Customisable shade & measurements',
    ],
    category: 'handbeaded',
    badges: ['New'],
    images: [
      '/assets/products/soraya-noir-pearl-open-cape-abaya.jpg',
      '/assets/products/layali-noir-pearl-cape-abaya.jpg',
      '/assets/products/samira-noir-cowl-beaded-gown.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Tonal Jet Pearls & Sequins',
        'Silver-Anthracite Accent Pearls',
      ],
      sleeveOptions: ['Open Flowing Cape Over Fitted Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'maryam-botanical-lace-cape-abaya',
    name: 'Maryam Botanical Lace Cape Abaya Set',
    price: 495,
    description:
      'Graceful columns of botanical crystal lace frame the front closure and elongated sleeve panels of this billowing white chiffon cape abaya, paired with a soft draped hijab.',
    colour: 'White',
    highlight: 'Elongated botanical crystal-lace panels along open cape & cuffs',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Breathable ivory-white chiffon cape with crepe under-abaya and lace appliqué',
    details: [
      'Vertical botanical lace & crystal columns',
      'Floor-length open cape sleeve drape',
      'Concealed front zip or open styling',
      'Coordinated inner under-abaya & chiffon hijab',
      'Custom colour & length supported',
    ],
    category: 'crystal-lace',
    badges: ['New'],
    images: [
      '/assets/products/maryam-floral-lace-cape-abaya.jpg',
      '/assets/products/yasmin-blossom-cape-gown.jpg',
      '/assets/products/fairouz-pearl-satin-open-abaya.jpg',
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('White', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'White Botanical Pearl Lace',
        'Champagne-Threaded Crystal Lace',
      ],
      sleeveOptions: ['Slit Cape Over Embroidered Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'fairouz-pearl-scatter-satin-abaya',
    name: 'Fairouz Pearl-Scatter Satin Open Abaya Coat',
    price: 445,
    description:
      'Cut in luminous pearl-ivory satin with a clean tailored collar lapel, the Fairouz shimmers with graduated hand-sewn pearls and sequins cascading from shoulder to hem.',
    colour: 'Pearl Ivory',
    highlight: 'Graduated pearl & sequin ombré across luminous duchess satin abaya',
    shipping: 'Complimentary worldwide shipping. Dispatched within 5–7 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Lustrous pearl-ivory duchess satin with smooth crepe inner lining',
    details: [
      'Dense-to-soft graduated pearl & sequin work',
      'Structured open-front couture abaya coat drape',
      'Full smooth satin inner lining',
      'Tailored notch-collar lapel neckline',
      'Available in Pearl Ivory & custom shades',
    ],
    category: 'collar-coat',
    badges: ['New'],
    images: [
      '/assets/products/fairouz-pearl-satin-open-abaya.jpg',
      '/assets/products/fairouz-pearl-satin-detail.jpg',
      '/assets/products/jawhara-ivory-capelet-gown.jpg',
      '/assets/products/safiya-pearl-drape-capelet-gown.jpg',
    ],
    availability: 'Ready for Atelier Dispatch',
    leadTimeNote: 'Dispatched within 5–7 business days',
    fabricSwatches: makeCustomSwatches('Pearl Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Graduated Pearl & Sequin Scatter',
        'Tone-on-Tone Minimal Pearl Cuff',
      ],
      sleeveOptions: ['Tailored Straight Satin Sleeve'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'yasmin-blossom-couture-cape-abaya',
    name: 'Yasmin Blossom Couture Cape Abaya',
    price: 660,
    description:
      'A romantic couture abaya silhouette in pure flowing crepe adorned with sculpted 3D blush and ivory floral appliqués, cascading crystal fringe along the yoke, and dramatic floor-length cape sleeves.',
    colour: 'White',
    highlight: '3D blush & silver blossom appliqués with cascading pearl fringe',
    shipping: 'Complimentary express worldwide shipping. Dispatched within 10–14 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Fluid bridal georgette crepe with full silk inner lining',
    details: [
      'Hand-sculpted 3D floral yoke & cuffs',
      'Cascading crystal & pearl fringe strands',
      'Full sweeping floor-length cape sleeves',
      'Modest high-neck tailored under-abaya',
      'Custom colour & bridal sizing available',
    ],
    category: 'bridal',
    badges: ['New'],
    images: [
      '/assets/products/yasmin-blossom-cape-gown.jpg',
      '/assets/products/nura-crystal-veil-bridal-abaya.jpg',
      '/assets/products/maryam-floral-lace-cape-abaya.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 10–14 business days · Custom bridal tailoring',
    fabricSwatches: makeCustomSwatches('White', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Blush Pink & Silver 3D Floral',
        'All-Ivory Tonal 3D Blossom',
      ],
      sleeveOptions: ['Split Cape Over Fitted Floral Cuff'],
      lengthOptions: ['Floor Train Allowance', 'Standard Atelier Length'],
    },
  },
  {
    slug: 'zaynab-imperial-beaded-capelet-abaya',
    name: 'Zaynab Imperial Beaded Capelet Abaya Set',
    price: 590,
    description:
      'Architectural chevron beadwork crowns the capelet and stand collar of the Zaynab, balanced by soft lantern sleeves and a sweeping obsidian chiffon abaya drape.',
    colour: 'Noir',
    highlight: 'Architectural hand-beaded noir capelet with lantern sleeves',
    shipping: 'Complimentary worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Couture black chiffon and Nidha crepe with full satin lining',
    details: [
      'Heavily hand-beaded chevron capelet yoke',
      'High structured beaded stand collar',
      'Voluminous lantern sleeves with beaded cuffs',
      'Full flowing double-layered chiffon abaya drape',
      'Custom colour & bespoke measurements',
    ],
    category: 'handbeaded',
    badges: ['New'],
    images: [
      '/assets/products/zaynab-noir-beaded-capelet-1.jpg',
      '/assets/products/zaynab-noir-beaded-capelet-2.jpg',
      '/assets/products/samira-noir-cowl-beaded-gown.jpg',
      '/assets/products/soraya-noir-pearl-open-cape-abaya.jpg',
    ],
    videoUrl: '/assets/aistudio/snapgram.io_d6ogjjoxbzko_1df30aa2.mp4',
    videoPoster: '/assets/video-posters/noir-chevron-beaded.jpg',
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days · Custom colour & size',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Noir Chevron Glass Beads & Sequins',
        'Champagne-Gold Contrast Beadwork',
      ],
      sleeveOptions: ['Lantern Sleeve with Beaded Cuff'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
  {
    slug: 'aliyah-cathedral-chevron-cape-abaya',
    name: 'Aliyah Cathedral Chevron Bridal Cape Abaya',
    price: 780,
    description:
      'Regal architectural precision defines the Aliyah — an intricately embroidered chevron silver-pearl tulle capelet flows into sweeping chiffon panels over an ivory duchess satin under-abaya.',
    colour: 'Ivory',
    highlight: 'Architectural chevron silver-pearl capelet & sweeping chiffon abaya cloak',
    shipping: 'Complimentary express worldwide shipping. Bridal atelier lead time 14–21 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Ivory duchess satin under-abaya with sheer chiffon cape and silver-beaded tulle overlay',
    details: [
      'Chevron crystal, sequin & pearl capelet',
      'High embroidered stand collar & cuffs',
      'Floor-sweeping airy chiffon cape wings',
      'Structured flared duchess satin under-abaya',
      'Complimentary bespoke bridal tailoring',
    ],
    category: 'bridal',
    badges: ['New', 'Bestseller'],
    images: [
      '/assets/products/aliyah-cathedral-chevron-cape-gown.jpg',
      '/assets/products/safiya-pearl-drape-capelet-gown.jpg',
      '/assets/products/jawhara-ivory-capelet-gown.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Bridal couture piece · Express dispatch in 14–21 business days',
    fabricSwatches: makeCustomSwatches('Ivory', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Silver Crystal & Ivory Pearl Chevron',
        'Antique Champagne Crystal Chevron',
      ],
      sleeveOptions: ['Sweeping Open Chiffon Cape Wings'],
      lengthOptions: ['Bridal Floor Length', 'Custom Heel Allowance'],
    },
  },
  {
    slug: 'layali-noir-pearl-cape-abaya',
    name: 'Layali Pearl-Cascade Couture Cape Abaya',
    price: 640,
    description:
      'Editorial drama crafted for evening receptions — midnight obsidian silk-crepe sculpted with a belted waist, ruffled stand collar, and luminous pearl constellations across the cape shoulders and hem.',
    colour: 'Noir',
    highlight: 'Dramatic belted cape silhouette with luminous pearl shoulder & hem scatter',
    shipping: 'Complimentary express worldwide shipping. Dispatched within 7–10 business days.',
    returns: 'Complimentary returns within 14 days. Items must be unworn with original packaging.',
    fabric: 'Heavyweight obsidian silk-crepe with satin waist sash and lining',
    details: [
      'Hand-placed pearl constellations on shoulders & hem',
      'Sweeping floor-length architectural cape',
      'Tailored satin waist sash & ruffled stand collar',
      'Includes coordinated obsidian silk hijab',
      'Custom colour & bespoke height tailoring',
    ],
    category: 'handbeaded',
    badges: ['New', 'Bestseller'],
    images: [
      '/assets/products/layali-noir-pearl-cape-abaya.jpg',
      '/assets/products/soraya-noir-pearl-open-cape-abaya.jpg',
      '/assets/products/zaynab-noir-beaded-capelet-1.jpg',
    ],
    availability: 'Made to Order',
    leadTimeNote: 'Dispatched within 7–10 business days · Custom colour & size',
    fabricSwatches: makeCustomSwatches('Noir', FULL_ATELIER_SHADES),
    customisation: {
      supportsCustomColour: true,
      embellishmentOptions: [
        'Luminous Pearl & Crystal Scatter',
        'Champagne-Gold Pearl Constellation',
      ],
      sleeveOptions: ['Full Floor-Length Dramatic Cape'],
      lengthOptions: ['Standard Atelier Length', 'Petite / Tall Custom Length'],
    },
  },
];

export type AtelierFilmCategory = 'handbeaded' | 'crystal-lace' | 'lookbook';

export interface AtelierFilm {
  id: string;
  number: string;
  title: LocalizedText;
  shade: LocalizedText;
  note: LocalizedText;
  duration: string;
  category: AtelierFilmCategory;
  videoUrl: string;
  posterUrl: string;
  to: string;
}

export const ATELIER_FILMS: AtelierFilm[] = [
  {
    id: 'yalwa-noir-motion',
    number: '01',
    title: { en: 'Yalwa Lace in Noir', ar: 'عباءة يلوى بالدانتيل الأسود' },
    shade: { en: 'Noir · 96 Hours of Handwork', ar: 'أسود · 96 ساعة من التطريز اليدوي' },
    note: {
      en: 'Hundreds of hand-placed noir crystals tracing delicate architectural lace panels in fluid motion.',
      ar: 'مئات من أحجار الكريستال الأسود المثبتة يدويًا على ألواح الدانتيل بانسيابية آسرة.',
    },
    duration: '0:09',
    category: 'crystal-lace',
    videoUrl: '/assets/aistudio/snapgram.io_d8lthrkenh93_7115b4f6.mp4',
    posterUrl: '/assets/video-posters/noir-yalwa-lace.jpg',
    to: '/product/yalwa-luxury-lace-abaya-set',
  },
  {
    id: 'emerald-prism-collar',
    number: '02',
    title: { en: 'Shams Prism Collar Study', ar: 'تفاصيل ياقة شمس المضيئة' },
    shade: { en: 'Emerald & Multi-Crystal', ar: 'زمردي · كريستال متعدد الأطياف' },
    note: {
      en: 'Dense aurora-borealis crystal collar tapering into hand-scattered droplets across deep emerald crepe.',
      ar: 'ياقة مرصّعة بكثافة بالكريستال المضيء تتناثر حباتها بانسيابية على الكريب الزمردي.',
    },
    duration: '0:13',
    category: 'handbeaded',
    videoUrl: '/assets/aistudio/snapgram.io_3qeqsdxzimze_f9bbe51b.mp4',
    posterUrl: '/assets/video-posters/emerald-crystal-collar.jpg',
    to: '/product/shams-rainbow-crystal-abaya-set',
  },
  {
    id: 'burgundy-lace-drape',
    number: '03',
    title: { en: 'Yalwa in Royal Burgundy', ar: 'يلوى بدرجة العنابي الملكي' },
    shade: { en: 'Deep Burgundy · Plum Lace', ar: 'عنابي داكن · دانتيل فاخر' },
    note: {
      en: 'Sculpted tonal beadwork over plum sheer lace tiers designed to catch evening warmth with every step.',
      ar: 'تطريز عنابي متناغم فوق طبقات الدانتيل الشفاف يعكس دفء الإضاءة مع كل خطوة.',
    },
    duration: '0:08',
    category: 'crystal-lace',
    videoUrl: '/assets/aistudio/snapgram.io_xpb52fobagjj_e2c5001b.mp4',
    posterUrl: '/assets/video-posters/burgundy-yalwa-lace.jpg',
    to: '/product/yalwa-luxury-lace-abaya-set',
  },
  {
    id: 'noir-gold-evening',
    number: '04',
    title: { en: 'Dhahab Noir & Gold Lookbook', ar: 'إطلالة ذهب بالأسود والذهبي' },
    shade: { en: 'Noir & Antique Gold · 72h', ar: 'أسود وذهبي معتّق · 72 ساعة' },
    note: {
      en: 'Crafted by two master artisans over 72 hours with more than 500 hand-sewn gold and obsidian crystals.',
      ar: 'نُفّذت بأيدي حرفيَّين خلال 72 ساعة بأكثر من 500 حجر كريستال ذهبي وأسود.',
    },
    duration: '0:09',
    category: 'lookbook',
    videoUrl: '/assets/aistudio/snapgram.io_hu7smehyjy9s_02c5e8f0.mp4',
    posterUrl: '/assets/video-posters/noir-gold-artisanal.jpg',
    to: '/product/dhahab-gold-luxury-abaya-set',
  },
  {
    id: 'noir-chevron-cape',
    number: '05',
    title: { en: 'Zaynab Chevron Beadwork', ar: 'تطريز زينب الهندسي' },
    shade: { en: 'Noir & Smoky Bronze', ar: 'أسود وبرونزي دخاني' },
    note: {
      en: 'Architectural chevron crystal tiers framing the yoke, sleeves, and matching hijab border.',
      ar: 'صفوف متناغمة من الكريستال الهندسي تزيّن الصدر والأكمام وحواف الحجاب.',
    },
    duration: '0:11',
    category: 'handbeaded',
    videoUrl: '/assets/aistudio/snapgram.io_d6ogjjoxbzko_1df30aa2.mp4',
    posterUrl: '/assets/video-posters/noir-chevron-beaded.jpg',
    to: '/product/zaynab-imperial-beaded-capelet-abaya',
  },
  {
    id: 'olive-amber-panels',
    number: '06',
    title: { en: 'Mahra Vertical Crystal Seams', ar: 'خطوط الكريستال على عباية مهرة' },
    shade: { en: 'Olive Green & Amber Gold', ar: 'زيتوني وعنبري ذهبي' },
    note: {
      en: 'Dual-column crystal seams and dense tassel-beaded cuffs rendered in earthy botanical olive and amber.',
      ar: 'خطوط تطريز مزدوجة وأكمام مرصّعة بكثافة بدرجات الزيتوني والعنبر الذهبي.',
    },
    duration: '0:34',
    category: 'handbeaded',
    videoUrl: '/assets/aistudio/snapgram.io_z2q7qqe3kdpy_d182b03a.mp4',
    posterUrl: '/assets/video-posters/olive-amber-trim.jpg',
    to: '/product/mahra-luxury-abaya-set',
  },
  {
    id: 'haya-cuff-palette',
    number: '07',
    title: { en: 'Haya Custom Cuff Spectrum', ar: 'أطياف ألوان أكمام هيا' },
    shade: { en: 'Lavender · Noir · Mocha · Gold', ar: 'لافندر · أسود · موكا · ذهبي' },
    note: {
      en: 'Japanese baguette and teardrop crystals hand-stitched along cuffs across five signature atelier colours.',
      ar: 'كريستال ياباني فاخر مُحاك يدويًا على الأكمام عبر خمسة ألوان مميّزة للدار.',
    },
    duration: '0:10',
    category: 'handbeaded',
    videoUrl: '/assets/aistudio/snapgram.io_faf1atwsjzex_5ce18ac7.mp4',
    posterUrl: '/assets/video-posters/cuff-shade-showcase.jpg',
    to: '/product/haya-handbeaded-abaya-set',
  },
  {
    id: 'ruby-eid-collar',
    number: '08',
    title: { en: 'Crimson Occasion Yoke & Cuff', ar: 'إطلالة الياقوت للمناسبات' },
    shade: { en: 'Ruby Red · Split Cuff', ar: 'أحمر ياقوتي · كم مفتوح' },
    note: {
      en: 'Vibrant crimson crepe anchored by a sculpted ruby crystal collar and split gemstone-bordered sleeves.',
      ar: 'كريب ياقوتي غني بياقة مرصّعة وأكمام مفتوحة محدّدة بالكريستال اللامع.',
    },
    duration: '0:16',
    category: 'lookbook',
    videoUrl: '/assets/aistudio/snapgram.io_fnc2tiwyp0xx_aaf10852.mp4',
    posterUrl: '/assets/video-posters/ruby-crystal-cuff.jpg',
    to: '/bespoke?occasion=Eid%20%26%20Celebration',
  },
  {
    id: 'lavender-crystal-closeup',
    number: '09',
    title: { en: 'Lavender Iridescent Panel', ar: 'تفصيل اللافندر الكريستالي' },
    shade: { en: 'Lavender · Aurora Crystal', ar: 'لافندر · كريستال قزحي' },
    note: {
      en: 'Macro inspection of hand-knotted lilac crystal garlands catching soft daylight along the front placket.',
      ar: 'نظرة قريبة على تطريز اللافندر الكريستالي الذي يعكس الضوء بنعومة على الواجهة.',
    },
    duration: '0:14',
    category: 'handbeaded',
    videoUrl: '/assets/aistudio/snapgram.io_l3yezmhogok9_520fac3c.mp4',
    posterUrl: '/assets/video-posters/lavender-iridescent-crystal.jpg',
    to: '/bespoke?garment=Abaya',
  },
  {
    id: 'noir-crystal-spine',
    number: '10',
    title: { en: 'Evening Spine Silhouette', ar: 'قصّة المساء المزيّنة بالظهر' },
    shade: { en: 'Midnight Noir · Back Detailing', ar: 'أسود ليلي · تطريز خلفي' },
    note: {
      en: 'Architectural crystal columns descending the back drape and bordered hijab for understated evening poise.',
      ar: 'خطوط كريستال مزدوجة تنسدل على الظهر وحواف الحجاب لحضور مسائي متفرّد.',
    },
    duration: '0:11',
    category: 'lookbook',
    videoUrl: '/assets/aistudio/snapgram.io_66y2n3tca3dk_4268da26.mp4',
    posterUrl: '/assets/video-posters/noir-crystal-spine.jpg',
    to: '/product/samira-midnight-cowl-cape-abaya',
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      'The Thana Abaya is unlike anything I have ever worn. The silk is impossibly soft and the Swarovski crystals catch every light in the room.',
    name: 'Amira K.',
    city: 'Boston, USA',
  },
  {
    quote:
      'I wore the Queen Mother set to my walimah and received compliments all night. The craftsmanship is unlike anything I have ever seen.',
    name: 'Fatima A.',
    city: 'Toronto, Canada',
  },
  {
    quote:
      'Maison Shamima understood my vision immediately. The custom sizing was perfect and the crystal lace is absolutely breathtaking.',
    name: 'Zainab M.',
    city: 'Brampton, Canada',
  },
  {
    quote:
      'The Hind arrived in the most beautiful packaging and the quality exceeded my expectations completely. I will be ordering again.',
    name: 'Maryam O.',
    city: 'London, UK',
  },
];

export const JOURNAL_STORIES: JournalStory[] = [
  {
    slug: 'your-bridal-abaya-imagined-by-you',
    image: `${CDN_BASE}/files/queen-mother-luxury-lace-abaya-set-farasher-style-cut-bridal-collection-5328037.png?v=1781161986&width=900`,
    category: { en: 'Bridal Couture', ar: 'أزياء العروس' },
    title: { en: 'Your Bridal Abaya, Imagined by You', ar: 'عباءة زفافكِ، كما تتخيّلينها' },
    excerpt: {
      en: 'Exploring the quiet majesty of winged-cape and Al Kimba abaya silhouettes tailored for nikkah and walimah.',
      ar: 'استكشافُ فخامة قصّات الكيب والكمبة المصمّمة لعبايات النكاح والوليمة.',
    },
    body: [
      {
        en: 'A bridal abaya creation should honour both the solemnity of the nikkah and the celebration of the walimah. At Maison Shamima, every bridal set begins with silhouette—choosing between the sweeping fluidity of a winged-cape abaya or the sculptural drape of the Al Kimba.',
        ar: 'تستحق إطلالة العروس عباءةً تجمع بين وقار النكاح وبهجة الوليمة. في ميزون شميمة، تبدأ كل إطلالة زفاف باختيار القصّة؛ بين انسيابية عباءة الكيب الواسعة أو فخامة تصميم الكمبة.',
      },
      {
        en: 'Each lace panel and crystal tone is thoughtfully considered around your shade preference—from pure silk ivory to luminous white—allowing a modest bridal abaya statement that remains unmistakably personal.',
        ar: 'تُختار ألواح الدانتيل ودرجات الكريستال بعناية لتتناغم مع اللون الذي تختارينه، من العاجي الحريري إلى الأبيض المضيء، لإطلالةِ عباءةِ زفافٍ لا تُشبه سواكِ.',
      },
    ],
  },
  {
    slug: 'the-art-of-hand-beading',
    image: `${CDN_BASE}/files/mahra-luxury-abaya-set-8774173.jpg?v=1794557773&width=900`,
    category: { en: 'The Maison', ar: 'الدار' },
    title: { en: 'The Art of Hand-Beading', ar: 'فنّ التطريز اليدوي' },
    excerpt: {
      en: 'How Korean crystals, Japanese beadwork and certified Swarovski stones shape light in motion.',
      ar: 'كيف يصوغ الكريستال الكوري والخرز الياباني وأحجار سواروفسكي الضوءَ مع كل خطوة.',
    },
    body: [
      {
        en: 'True embellishment never overwhelms an abaya; it guides the eye along the shoulder, cuff and collar so the cloth retains its natural poise. Whether rendered in cascading Japanese crystals or gold metallic lace, every detail is placed with deliberate restraint.',
        ar: 'الزخرفة الراقية لا تُثقل العباءة بل تقود النظر بنعومة على امتداد الكتف والمعصم والياقة ليحافظ القماش على توازنه الطبيعي.',
      },
      {
        en: 'From subtle everyday shimmer on lightweight Nidha crepe to pure silk paired with certified Swarovski gemstones, surface artistry defines the character of every piece.',
        ar: 'من بريقٍ هادئ على الكريب الخفيف للاستخدام اليومي، إلى الحرير الخالص المرصّع بأحجار سواروفسكي المعتمدة، يمنح الاهتمام بالتفاصيل كل قطعة شخصيتها.',
      },
    ],
  },
  {
    slug: 'modern-modesty-made-in-dubai',
    image: `${CDN_BASE}/files/qamar-in-sage-green-set-8840578.png?v=1781035461&width=900`,
    category: { en: 'Styling', ar: 'تنسيق الأزياء' },
    title: { en: 'Modern Abaya Couture, Made in Dubai', ar: 'عباءة الأناقة المعاصرة، في دبي' },
    excerpt: {
      en: 'Dressing across climates and occasions—from architectural plissé coat abayas to three-piece evening sets.',
      ar: 'أناقةٌ تتنقل بانسيابية بين الأجواء والمناسبات، من عبايات المعطف ذات الكسرات المعمارية إلى أطقم المساء.',
    },
    body: [
      {
        en: 'Contemporary luxury abaya dressing moves fluidly between professional clarity and evening poise. Structured collar abayas in 300gsm crepe hold crisp architectural lines, while breathable 240gsm Nidha and crepe-de-chine offer effortless drape.',
        ar: 'تجمع أناقة العباءة المعاصرة بين الحضور العملي المهيب ورقيّ السهرات؛ فالعبايات ذات الياقات المهيكلة تحافظ على خطوطٍ واضحة، بينما تمنح الأقمشة الخفيفة انسيابية مريحة.',
      },
      {
        en: 'Paired with coordinated inner under-abayas and matching hijabs, each three-piece composition removes friction from dressing—leaving only quiet confidence.',
        ar: 'ومع البطانة الداخلية والحجاب المتناسقين، يغدو التنسيق سلسًا ليترك لكِ حضورًا واثقًا وهادئًا.',
      },
    ],
  },
];

export const CRAFTSMANSHIP_PILLARS: {
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}[] = [
  {
    number: '01',
    title: { en: 'The Art of Embroidery', ar: 'فنّ التطريز' },
    description: {
      en: 'Expressive embroidery motifs trace cuffs, collars and sweeping front panels with rhythmic precision.',
      ar: 'زخارف تطريزية مدروسة ترسم ملامح الأكمام والياقات والألواح الأمامية بتوازنٍ متقن.',
    },
  },
  {
    number: '02',
    title: { en: 'Refined Embellishments', ar: 'الزخارف الراقية' },
    description: {
      en: 'Korean crystals, Japanese beadwork and certified Swarovski stones catch ambient light without excess.',
      ar: 'كريستال كوري وخرز ياباني وأحجار سواروفسكي معتمدة تعكس الضوء برقيٍّ بعيد عن المبالغة.',
    },
  },
  {
    number: '03',
    title: { en: 'Beautiful Fabrics', ar: 'الأقمشة الفاخرة' },
    description: {
      en: 'Premium 240–300gsm Nidha crepe, crepe-de-chine, plissé weaves, delicate lace and 100% pure silk.',
      ar: 'كريب ندى فاخر، كريب دي شين، نسيج البليسيه، الدانتيل الرقيق والحرير الخالص.',
    },
  },
  {
    number: '04',
    title: { en: 'Thoughtful Details', ar: 'التفاصيل المدروسة' },
    description: {
      en: 'Silk and satin inner under-abayas, clean collar interlining, balanced proportions and coordinated hijabs.',
      ar: 'بطانات داخلية من الحرير والساتان، ياقات متقنة البنية، وتناسقٌ متكامل مع الحجاب.',
    },
  },
  {
    number: '05',
    title: { en: 'Made with Individuality', ar: 'صُمّمت بفرادة' },
    description: {
      en: 'Personalised shade selections, crystal tones and bespoke sizing allow each piece to belong to its wearer.',
      ar: 'خيارات تخصيص للألوان ودرجات الكريستال والمقاسات لتغدو كل قطعة تعبيرًا شخصيًا عن صاحبتها.',
    },
  },
];

export const INTERNATIONAL_REGIONS: RegionInfo[] = [
  {
    code: 'AE',
    name: { en: 'United Arab Emirates', ar: 'الإمارات العربية المتحدة' },
    dispatchNote: {
      en: 'Complimentary courier delivery across Dubai, Abu Dhabi & Emirates.',
      ar: 'توصيل مجاني إلى دبي وأبوظبي وجميع الإمارات.',
    },
    defaultCurrency: 'AED',
  },
  {
    code: 'SA',
    name: { en: 'Saudi Arabia', ar: 'المملكة العربية السعودية' },
    dispatchNote: {
      en: 'Complimentary international express shipping to Riyadh, Jeddah & KSA.',
      ar: 'شحن دولي سريع مجاني إلى الرياض وجدة وجميع المناطق.',
    },
    defaultCurrency: 'SAR',
  },
  {
    code: 'KW',
    name: { en: 'Kuwait', ar: 'الكويت' },
    dispatchNote: {
      en: 'Complimentary worldwide shipping with personal couture coordination.',
      ar: 'شحن دولي مجاني مع متابعة شخصية لطلبكِ.',
    },
    defaultCurrency: 'KWD',
  },
  {
    code: 'QA',
    name: { en: 'Qatar', ar: 'قطر' },
    dispatchNote: {
      en: 'Complimentary worldwide shipping to Doha and across Qatar.',
      ar: 'شحن دولي مجاني إلى الدوحة وجميع أنحاء قطر.',
    },
    defaultCurrency: 'QAR',
  },
  {
    code: 'BH',
    name: { en: 'Bahrain', ar: 'البحرين' },
    dispatchNote: {
      en: 'Complimentary worldwide shipping with tracked express dispatch.',
      ar: 'شحن دولي مجاني مع خدمة تتبع سريعة.',
    },
    defaultCurrency: 'USD',
  },
  {
    code: 'OM',
    name: { en: 'Oman', ar: 'عُمان' },
    dispatchNote: {
      en: 'Complimentary worldwide shipping across Muscat and Oman.',
      ar: 'شحن دولي مجاني إلى مسقط وجميع أنحاء عُمان.',
    },
    defaultCurrency: 'USD',
  },
  {
    code: 'LY',
    name: { en: 'Libya', ar: 'ليبيا' },
    dispatchNote: {
      en: 'Personalised international dispatch confirmed directly with our team.',
      ar: 'تنسيق الشحن الدولي يتم تأكيده مباشرة عبر فريقنا.',
    },
    defaultCurrency: 'USD',
  },
  {
    code: 'IN',
    name: { en: 'India', ar: 'الهند' },
    dispatchNote: {
      en: 'Complimentary insured courier delivery across India.',
      ar: 'توصيل مؤمّن ومجاني إلى جميع مدن الهند.',
    },
    defaultCurrency: 'INR',
  },
  {
    code: 'GB',
    name: { en: 'United Kingdom', ar: 'المملكة المتحدة' },
    dispatchNote: {
      en: 'Complimentary international delivery across London & the UK.',
      ar: 'توصيل دولي مجاني إلى لندن والمملكة المتحدة.',
    },
    defaultCurrency: 'GBP',
  },
  {
    code: 'EU',
    name: { en: 'Europe', ar: 'أوروبا' },
    dispatchNote: {
      en: 'Complimentary international courier delivery across Europe.',
      ar: 'شحن دولي مجاني عبر البريد السريع إلى أوروبا.',
    },
    defaultCurrency: 'EUR',
  },
  {
    code: 'US',
    name: { en: 'United States', ar: 'الولايات المتحدة' },
    dispatchNote: {
      en: 'Complimentary worldwide express shipping across the USA.',
      ar: 'شحن دولي سريع مجاني إلى جميع الولايات المتحدة.',
    },
    defaultCurrency: 'USD',
  },
  {
    code: 'AU',
    name: { en: 'Australia', ar: 'أستراليا' },
    dispatchNote: {
      en: 'Complimentary worldwide express shipping to Australia.',
      ar: 'شحن دولي سريع مجاني إلى أستراليا.',
    },
    defaultCurrency: 'AUD',
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function getCollectionBySlug(slug: string): Collection | undefined {
  return COLLECTIONS.find((c) => c.slug === slug);
}

export function getProductsByCategory(category: string): Product[] {
  return PRODUCTS.filter((p) => p.category === category);
}

export function formatUSD(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function formatCurrencyFromUSD(
  amountUSD: number,
  currencyCode: CurrencyCode = 'USD'
): string {
  const cfg = getCurrencyConfig(currencyCode);
  const converted = Math.round(amountUSD * cfg.rateFromUSD);
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    maximumFractionDigits: cfg.decimals,
  })}`;
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name';

export function sortProducts(items: Product[], sort: SortOption): Product[] {
  const list = [...items];
  if (sort === 'price-asc') return list.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') return list.sort((a, b) => b.price - a.price);
  if (sort === 'name') return list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}
