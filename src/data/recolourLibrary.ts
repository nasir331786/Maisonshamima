export type ColourFamily =
  | 'Classic Neutrals'
  | 'Elegant Browns'
  | 'Green Collection'
  | 'Blue Collection'
  | 'Red Collection'
  | 'Pink Collection'
  | 'Purple Collection'
  | 'Metallic & Special Shades';

export const COLOUR_FAMILIES: ColourFamily[] = [
  'Classic Neutrals',
  'Elegant Browns',
  'Green Collection',
  'Blue Collection',
  'Red Collection',
  'Pink Collection',
  'Purple Collection',
  'Metallic & Special Shades',
];

export interface RecolourShadeSpec {
  name: string;
  hex: string;
  family: ColourFamily;
  gradient?: string;
}

export const GARMENT_RECOLOUR_REGIONS = [
  {
    id: 'entire-silhouette',
    label: { en: 'Main Garment Fabric', ar: 'قماش التصميم الرئيسي' },
    promptTarget: 'the main garment body, sleeves, and outer abaya fabric',
  },
  {
    id: 'outer-abaya',
    label: { en: 'Outer Abaya Only', ar: 'العباءة الخارجية فقط' },
    promptTarget: 'only the outer open-front abaya layer and sleeves, keeping the inner under-abaya layer untouched',
  },
  {
    id: 'inner-slip',
    label: { en: 'Inner Under-Abaya', ar: 'البطانة الداخلية للعباءة' },
    promptTarget: 'only the inner under-abaya satin/crepe layer, keeping the outer abaya layer untouched',
  },
  {
    id: 'matching-hijab',
    label: { en: 'Coordinated Hijab / Shayla', ar: 'الشيلة / الحجاب المتناغم' },
    promptTarget: 'only the head wrap / shayla hijab fabric, keeping the main abaya body untouched',
  },
  {
    id: 'trim-panel',
    label: { en: 'Lace Panel & Trim Base', ar: 'قماش ألواح الدانتيل والحواف' },
    promptTarget: 'only the lace textile base / trim fabric backing while preserving crystal bead glint untouched',
  },
] as const;

export type GarmentRegionId = (typeof GARMENT_RECOLOUR_REGIONS)[number]['id'];

export const RECOLOUR_SHADE_LIBRARY: RecolourShadeSpec[] = [
  // Classic Neutrals
  { name: 'Black', hex: '#14120F', family: 'Classic Neutrals' },
  { name: 'Noir', hex: '#14120F', family: 'Classic Neutrals' },
  { name: 'White', hex: '#FFFFFF', family: 'Classic Neutrals' },
  { name: 'Pearl Ivory', hex: '#F8F4EC', family: 'Classic Neutrals' },
  { name: 'Ivory', hex: '#F8F4EC', family: 'Classic Neutrals' },
  { name: 'Champagne', hex: '#C2A477', family: 'Classic Neutrals' },
  { name: 'Beige', hex: '#D8C7B0', family: 'Classic Neutrals' },
  { name: 'Cream', hex: '#EFE8D8', family: 'Classic Neutrals' },
  // Elegant Browns
  { name: 'Mocha', hex: '#7A6150', family: 'Elegant Browns' },
  { name: 'Chocolate', hex: '#4A3123', family: 'Elegant Browns' },
  { name: 'Brown', hex: '#5A4131', family: 'Elegant Browns' },
  // Green Collection
  { name: 'Emerald Green', hex: '#184A38', family: 'Green Collection' },
  { name: 'Forest Green', hex: '#233D2E', family: 'Green Collection' },
  { name: 'Olive', hex: '#5E6850', family: 'Green Collection' },
  { name: 'Olive Green', hex: '#5E6850', family: 'Green Collection' },
  { name: 'Sage Green', hex: '#889982', family: 'Green Collection' },
  // Blue Collection
  { name: 'Royal Blue', hex: '#1F3F7A', family: 'Blue Collection' },
  { name: 'Navy Blue', hex: '#1D2944', family: 'Blue Collection' },
  { name: 'Sky Blue', hex: '#88A6C2', family: 'Blue Collection' },
  { name: 'Teal', hex: '#1E5B61', family: 'Blue Collection' },
  { name: 'Turquoise', hex: '#47949B', family: 'Blue Collection' },
  // Red Collection
  { name: 'Burgundy', hex: '#581D29', family: 'Red Collection' },
  { name: 'Wine Red', hex: '#6B212D', family: 'Red Collection' },
  { name: 'Ruby Red', hex: '#8A2331', family: 'Red Collection' },
  { name: 'Terracotta', hex: '#A65E46', family: 'Red Collection' },
  // Pink Collection
  { name: 'Dusty Pink', hex: '#B99294', family: 'Pink Collection' },
  { name: 'Blush Pink', hex: '#E6C9C7', family: 'Pink Collection' },
  { name: 'Rose Pink', hex: '#C9959A', family: 'Pink Collection' },
  // Purple Collection
  { name: 'Mauve', hex: '#9D7B88', family: 'Purple Collection' },
  { name: 'Lavender', hex: '#B7A7C7', family: 'Purple Collection' },
  { name: 'Lilac', hex: '#C8B8D6', family: 'Purple Collection' },
  { name: 'Deep Plum', hex: '#4F2B47', family: 'Purple Collection' },
  { name: 'Plum', hex: '#4F2B47', family: 'Purple Collection' },
  // Metallic & Special Shades
  { name: 'Silver Grey', hex: '#B8BBC0', family: 'Metallic & Special Shades' },
  { name: 'Charcoal', hex: '#383838', family: 'Metallic & Special Shades' },
  { name: 'Antique Gold', hex: '#C2A477', family: 'Metallic & Special Shades' },
  { name: 'Gold', hex: '#C2A477', family: 'Metallic & Special Shades' },
  { name: 'Copper', hex: '#9C5E3E', family: 'Metallic & Special Shades' },
  {
    name: 'Multi-Crystal',
    hex: '#D4D0C8',
    family: 'Metallic & Special Shades',
    gradient:
      'conic-gradient(from 45deg, #E8DCC8, #C2A477, #B9A093, #88A6C2, #F8F4EC, #E8DCC8)',
  },
];

/** Canonical 25 customer-facing recolour shades (excluding alias duplicates) */
export const CANONICAL_RECOLOUR_SHADES: RecolourShadeSpec[] = RECOLOUR_SHADE_LIBRARY.filter(
  (s) => !['Noir', 'Ivory', 'Olive Green', 'Brown', 'Plum', 'Gold'].includes(s.name)
);

export type RecolourModelId = 'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-2.1';

export interface RecolourConfigSnapshot {
  enabled: boolean;
  allowCustomColours: boolean;
  model: RecolourModelId;
  hourlyRateLimit: number;
  dailyLimit: number;
  aiConfigured: boolean;
  estimatedCostPerImageUsd: number;
  dailyUsageCount: number;
  enabledColourNames: string[];
  productAllowedColours: Record<string, string[]>;
}

export interface GeneratedPreviewRecord {
  id: string;
  reference: string;
  productSlug: string;
  productName: string;
  originalImageUrl: string;
  previewDataUrl: string;
  colourName: string;
  colourCode: string;
  garmentRegion: GarmentRegionId;
  isCustomColour: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  reviewerNote?: string;
  model: RecolourModelId;
  createdAt: string;
}
