import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  CANONICAL_RECOLOUR_SHADES,
  GARMENT_RECOLOUR_REGIONS,
  type GarmentRegionId,
  type GeneratedPreviewRecord,
  type RecolourConfigSnapshot,
  type RecolourModelId,
} from './src/data/recolourLibrary.ts';
import {
  DEFAULT_VIDEO_SHOWCASE,
  type CraftsmanshipVideoConfig,
  type HeroVideoConfig,
  type ShowcaseVideoItem,
  type VideoCategory,
  type VideoShowcaseSnapshot,
} from './src/data/videoLibrary.ts';
import {
  COLLECTIONS,
  CURRENCIES,
  formatCurrencyFromUSD,
  type CurrencyCode,
} from './src/data/catalog.ts';
import {
  getDb,
  getDbProductBySlug,
  listStorefrontProducts,
  runInTransaction,
} from './src/server/db.ts';
import {
  registerStoreAndAdminRoutes,
  verifyAdminJwt,
} from './src/server/adminRoutes.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'recolour-store.json');
const VIDEO_STORE_PATH = path.resolve(DATA_DIR, 'video-showcase.json');
const ANALYTICS_STORE_PATH = path.resolve(DATA_DIR, 'analytics-store.json');
const LOCAL_PRODUCTS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'products');
const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'assets', 'uploads');
const ALLOWED_CDN_HOSTS = new Set(['www.maisonashshifa.com', 'maisonashshifa.com']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const VALID_VIDEO_CATEGORIES = new Set<VideoCategory>([
  'signature-abaya',
  'hand-embroidery',
  'crystal-lace',
  'occasion-abaya',
  'bridal-abaya',
  'craftsmanship',
  'bespoke',
]);
const VALID_MODELS = new Set<RecolourModelId>([
  'gemini-3.1-flash-lite-image',
  'gemini-nano-banana-2.1',
]);
const VALID_REGIONS = new Set<string>(GARMENT_RECOLOUR_REGIONS.map((r) => r.id));

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AdminCredentialStore {
  salt: string;
  hashHex: string;
}

interface PersistedRecolourState {
  enabled: boolean;
  allowCustomColours: boolean;
  model: RecolourModelId;
  hourlyRateLimit: number;
  dailyLimit: number;
  dailyDate: string;
  dailyUsageCount: number;
  enabledColourNames: string[];
  productAllowedColours: Record<string, string[]>;
  previews: GeneratedPreviewRecord[];
  cacheIndex: Record<string, string>; // cacheKey -> previewId
  adminCredential: AdminCredentialStore | null;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultState(): PersistedRecolourState {
  return {
    enabled: true,
    allowCustomColours: true,
    model: 'gemini-3.1-flash-lite-image',
    hourlyRateLimit: 15,
    dailyLimit: 200,
    dailyDate: todayUtc(),
    dailyUsageCount: 0,
    enabledColourNames: CANONICAL_RECOLOUR_SHADES.map((s) => s.name),
    productAllowedColours: {},
    previews: [],
    cacheIndex: {},
    adminCredential: null,
  };
}

function loadStore(): PersistedRecolourState {
  try {
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      return defaultState();
    }
    if (!fs.existsSync(STORE_PATH)) {
      return defaultState();
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedRecolourState>;
    const base = defaultState();
    return {
      ...base,
      ...parsed,
      enabledColourNames: Array.isArray(parsed.enabledColourNames)
        ? parsed.enabledColourNames
        : base.enabledColourNames,
      productAllowedColours:
        parsed.productAllowedColours && typeof parsed.productAllowedColours === 'object'
          ? parsed.productAllowedColours
          : {},
      previews: Array.isArray(parsed.previews) ? parsed.previews : [],
      cacheIndex:
        parsed.cacheIndex && typeof parsed.cacheIndex === 'object' ? parsed.cacheIndex : {},
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    return defaultState();
  }
}

function saveStore(state: PersistedRecolourState): void {
  if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

const state: PersistedRecolourState = loadStore();

function cloneDefaultVideoState(): VideoShowcaseSnapshot {
  return JSON.parse(JSON.stringify(DEFAULT_VIDEO_SHOWCASE)) as VideoShowcaseSnapshot;
}

function sanitizePersistedVideoItem(
  item: ShowcaseVideoItem,
  defItems: ShowcaseVideoItem[]
): ShowcaseVideoItem {
  if (item.id === 'world-kaftan-collection') {
    const replacement = defItems.find((d) => d.id === 'world-crystal-lace-abaya');
    if (replacement) return replacement;
  }
  if (item.id === 'world-farasha-collection') {
    const replacement = defItems.find((d) => d.id === 'world-bridal-abaya');
    if (replacement) return replacement;
  }
  const rawCategory = String(item.category || '');
  const mappedCategory: VideoCategory =
    rawCategory === 'kaftan'
      ? 'occasion-abaya'
      : rawCategory === 'farasha'
        ? 'bridal-abaya'
        : VALID_VIDEO_CATEGORIES.has(item.category)
          ? item.category
          : 'signature-abaya';
  return {
    ...item,
    category: mappedCategory,
  };
}

function loadVideoState(): VideoShowcaseSnapshot {
  try {
    if (!VIDEO_STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      return cloneDefaultVideoState();
    }
    if (!fs.existsSync(VIDEO_STORE_PATH)) {
      return cloneDefaultVideoState();
    }
    const raw = fs.readFileSync(VIDEO_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VideoShowcaseSnapshot>;
    const def = cloneDefaultVideoState();
    const rawItems =
      Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : def.items;
    return {
      hero: { ...def.hero, ...(parsed.hero || {}) },
      craftsmanship: { ...def.craftsmanship, ...(parsed.craftsmanship || {}) },
      items: rawItems.map((item) => sanitizePersistedVideoItem(item, def.items)),
    };
  } catch {
    return cloneDefaultVideoState();
  }
}

function saveVideoState(next: VideoShowcaseSnapshot): void {
  if (!VIDEO_STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(VIDEO_STORE_PATH, JSON.stringify(next, null, 2), 'utf8');
}

const VALID_ANALYTICS_EVENTS = [
  'video_view',
  'video_complete',
  'collection_click',
  'product_view',
  'wishlist_add',
  'whatsapp_click',
  'bespoke_enquiry',
  'add_to_bag',
  'order_enquiry',
  'newsletter_subscribe',
  'currency_change',
] as const;

type AnalyticsEventName = (typeof VALID_ANALYTICS_EVENTS)[number];
const ANALYTICS_EVENT_SET = new Set<string>(VALID_ANALYTICS_EVENTS);

interface AnalyticsEventEntry {
  id: string;
  eventType: AnalyticsEventName;
  metadata: Record<string, string>;
  createdAt: string;
}

interface PersistedAnalyticsState {
  counts: Record<AnalyticsEventName, number>;
  topProducts: Record<string, { views: number; adds: number; wishlists: number }>;
  topFilms: Record<string, { title: string; views: number; completes: number }>;
  recentEvents: AnalyticsEventEntry[];
}

function defaultAnalyticsState(): PersistedAnalyticsState {
  const counts = Object.fromEntries(
    VALID_ANALYTICS_EVENTS.map((evt) => [evt, 0])
  ) as Record<AnalyticsEventName, number>;
  return {
    counts,
    topProducts: {},
    topFilms: {},
    recentEvents: [],
  };
}

function loadAnalyticsState(): PersistedAnalyticsState {
  try {
    if (!ANALYTICS_STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      return defaultAnalyticsState();
    }
    if (!fs.existsSync(ANALYTICS_STORE_PATH)) {
      return defaultAnalyticsState();
    }
    const raw = fs.readFileSync(ANALYTICS_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedAnalyticsState>;
    const base = defaultAnalyticsState();
    return {
      counts: { ...base.counts, ...(parsed.counts || {}) },
      topProducts:
        parsed.topProducts && typeof parsed.topProducts === 'object'
          ? parsed.topProducts
          : {},
      topFilms:
        parsed.topFilms && typeof parsed.topFilms === 'object' ? parsed.topFilms : {},
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents.slice(0, 50) : [],
    };
  } catch {
    return defaultAnalyticsState();
  }
}

function saveAnalyticsState(next: PersistedAnalyticsState): void {
  if (!ANALYTICS_STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(ANALYTICS_STORE_PATH, JSON.stringify(next, null, 2), 'utf8');
}

const analyticsState: PersistedAnalyticsState = loadAnalyticsState();

interface DirectOrderLineItem {
  productId?: string;
  sku?: string;
  slug: string;
  name: string;
  size: string;
  qty: number;
  colour: string;
  colourCode: string;
  unitPriceUsd: number;
  lineTotalUsd: number;
  customisationNote?: string;
}

interface DirectOrderRecord {
  id: string;
  reference: string;
  createdAt: string;
  status: string;
  paymentStatus?: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
    city: string;
    postalCode: string;
    address: string;
  };
  paymentMethod: string;
  notes?: string;
  currencyCode: CurrencyCode;
  subtotalUsd: number;
  discountCode?: string | null;
  discountAmountUsd?: number;
  totalUsd?: number;
  formattedTotal: string;
  items: DirectOrderLineItem[];
}

const VALID_CURRENCY_SET = new Set<string>(CURRENCIES.map((c) => c.code));
const VALID_PAYMENT_METHODS = new Set<string>([
  'Private Concierge Invoice & Encrypted Card Link',
  'Direct Bank Wire Transfer',
  'Cash on Delivery (UAE & GCC)',
]);
const ORDER_EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const GCC_COUNTRY_REGEX =
  /\b(ae|sa|kw|qa|bh|om|uae|united arab emirates|dubai|abu dhabi|sharjah|ajman|fujairah|ras al khaimah|umm al quwain|saudi|saudi arabia|ksa|riyadh|jeddah|dammam|kuwait|qatar|doha|bahrain|manama|oman|muscat)\b/i;

function isGccDestination(countryText: string): boolean {
  return GCC_COUNTRY_REGEX.test(countryText.trim());
}

function validateMediaUrl(raw: unknown, allowEmpty = false): string | null {
  if (typeof raw !== 'string') return allowEmpty ? '' : null;
  const trimmed = raw.trim();
  if (!trimmed) return allowEmpty ? '' : null;
  if (trimmed.includes('..') || trimmed.includes('\\')) return null;
  if (/^\/assets\/(aistudio|videos|video-posters|products|uploads)\/[a-z0-9._-]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_CDN_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (!parsed.pathname.startsWith('/cdn/shop/')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function validateAppRoute(raw: unknown): string {
  if (typeof raw !== 'string') return '/shop';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/shop';
  if (!/^\/[a-z0-9\-_/?=&%]*$/i.test(trimmed)) return '/shop';
  return trimmed.slice(0, 160);
}

function detectUploadedMedia(
  buf: Buffer,
  expectedKind: 'video' | 'image'
): { ext: string; mimeType: string } | null {
  if (buf.byteLength < 12) return null;
  if (expectedKind === 'video') {
    // MP4 / ISO-BMFF container: bytes 4..8 === 'ftyp'
    if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
      return { ext: 'mp4', mimeType: 'video/mp4' };
    }
    // WebM / EBML header: 1A 45 DF A3
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
      return { ext: 'webm', mimeType: 'video/webm' };
    }
    return null;
  }

  // Image magic bytes
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mimeType: 'image/png' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }
  return null;
}

const videoState: VideoShowcaseSnapshot = loadVideoState();
const ipRequestLog = new Map<string, number[]>();
const endpointRateBuckets = new Map<string, Map<string, number[]>>();
let billingBlockedKeyHash: string | null = null;

function checkRateLimit(
  bucketName: string,
  clientIp: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  let bucket = endpointRateBuckets.get(bucketName);
  if (!bucket) {
    bucket = new Map<string, number[]>();
    endpointRateBuckets.set(bucketName, bucket);
  }
  const existing = (bucket.get(clientIp) || []).filter((t) => now - t < windowMs);
  if (existing.length >= maxRequests) {
    bucket.set(clientIp, existing);
    return false;
  }
  existing.push(now);
  bucket.set(clientIp, existing);
  if (bucket.size > 2000) {
    // Periodic pruning of expired entries
    for (const [ip, times] of bucket.entries()) {
      if (times.every((t) => now - t >= windowMs)) {
        bucket.delete(ip);
      }
    }
  }
  return true;
}

function keyFingerprint(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
}

function isAiKeyActiveAndBillable(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return false;
  return billingBlockedKeyHash !== keyFingerprint(apiKey);
}

function ensureDailyCounterCurrent(): void {
  const today = todayUtc();
  if (state.dailyDate !== today) {
    state.dailyDate = today;
    state.dailyUsageCount = 0;
    saveStore(state);
  }
}

function estimateCostUsd(model: RecolourModelId): number {
  return model === 'gemini-nano-banana-2.1' ? 0.08 : 0.035;
}

function getConfigSnapshot(): RecolourConfigSnapshot {
  ensureDailyCounterCurrent();
  return {
    enabled: state.enabled,
    allowCustomColours: state.allowCustomColours,
    model: state.model,
    hourlyRateLimit: state.hourlyRateLimit,
    dailyLimit: state.dailyLimit,
    aiConfigured: isAiKeyActiveAndBillable(),
    estimatedCostPerImageUsd: estimateCostUsd(state.model),
    dailyUsageCount: state.dailyUsageCount,
    enabledColourNames: state.enabledColourNames,
    productAllowedColours: state.productAllowedColours,
  };
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode, 'utf8');
    const b = Buffer.from(envPass, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (!state.adminCredential) return false;
  const candidate = hashPasscode(passcode, state.adminCredential.salt);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(state.adminCredential.hashHex, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function issueAdminToken(): string {
  const payload = JSON.stringify({
    role: 'atelier-admin',
    exp: Date.now() + 8 * 60 * 60 * 1000,
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const jwtPayload = verifyAdminJwt(token, SESSION_SECRET);
  if (jwtPayload) {
    try {
      const db = getDb();
      const row = db
        .prepare('SELECT is_active FROM admin_users WHERE id = ? LIMIT 1')
        .get(jwtPayload.sub) as { is_active?: number } | undefined;
      if (row && Number(row.is_active) === 1) {
        return true;
      }
    } catch {
      return false;
    }
  }
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      exp?: number;
      role?: string;
    };
    return parsed.role === 'atelier-admin' && Number(parsed.exp) > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = req.header('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  if (!match || !verifyAdminToken(match[1])) {
    res.status(401).json({ ok: false, error: 'Unauthorized atelier session.' });
    return;
  }
  next();
}

type ValidatedImageSource =
  | { kind: 'remote'; url: URL; normalized: string }
  | { kind: 'local'; filePath: string; mimeType: string; normalized: string };

function validateAllowedImageUrl(rawUrl: string): ValidatedImageSource | null {
  if (rawUrl.startsWith('/assets/products/')) {
    const filename = rawUrl.slice('/assets/products/'.length);
    if (!/^[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp)$/i.test(filename)) {
      return null;
    }
    const resolved = path.resolve(LOCAL_PRODUCTS_DIR, filename);
    if (!resolved.startsWith(LOCAL_PRODUCTS_DIR + path.sep)) return null;
    if (!fs.existsSync(resolved)) return null;
    const ext = path.extname(filename).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return { kind: 'local', filePath: resolved, mimeType, normalized: rawUrl };
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_CDN_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    if (!parsed.pathname.startsWith('/cdn/shop/')) return null;
    return { kind: 'remote', url: parsed, normalized: parsed.toString() };
  } catch {
    return null;
  }
}

function getClientIp(req: Request): string {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function buildRecolourPrompt(params: {
  productName: string;
  colourName: string;
  colourCode: string;
  garmentRegion: GarmentRegionId;
}): string {
  const regionSpec =
    GARMENT_RECOLOUR_REGIONS.find((r) => r.id === params.garmentRegion) ??
    GARMENT_RECOLOUR_REGIONS[0];

  return [
    `Edit this luxury abaya couture product photograph (${params.productName}).`,
    `Change the fabric colour of ${regionSpec.promptTarget} precisely to ${params.colourName} (hex reference ${params.colourCode}).`,
    'STRICT PRESERVATION RULES — DO NOT ALTER:',
    '- Preserve the exact embroidery motifs, lace patterns, crystals, beads, Swarovski stones, metallic threads, pearls, stitching, seams, and borders in their original metallic/crystal sparkle.',
    '- Preserve the exact natural fabric drape, folds, shadows, highlights, creases, silhouette, sleeves, and neckline.',
    '- Preserve the model’s skin tone, hands, face, hair, posture, and any unrelated garment layers or accessories.',
    '- Preserve the exact studio background, lighting, framing, and proportions untouched.',
    'Produce a photorealistic e-commerce photograph where only the requested textile dye colour is transformed naturally.',
  ].join('\n');
}

function isValidHex(hex: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

async function fetchAllowlistedImageBase64(source: ValidatedImageSource): Promise<{
  base64: string;
  mimeType: string;
}> {
  if (source.kind === 'local') {
    const buf = fs.readFileSync(source.filePath);
    if (buf.byteLength === 0 || buf.byteLength > 10 * 1024 * 1024) {
      throw new Error('Source photograph failed size validation (must be >0 B and <=10 MB).');
    }
    return {
      base64: buf.toString('base64'),
      mimeType: source.mimeType,
    };
  }
  const response = await fetch(source.url.toString(), {
    method: 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch source product photograph (HTTP ${response.status}).`);
  }
  const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(contentType)) {
    throw new Error(`Unsupported source image format: ${contentType || 'unknown'}.`);
  }
  const arrayBuf = await response.arrayBuffer();
  if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 10 * 1024 * 1024) {
    throw new Error('Source photograph failed size validation (must be >0 B and <=10 MB).');
  }
  return {
    base64: Buffer.from(arrayBuf).toString('base64'),
    mimeType: contentType,
  };
}

async function startServer() {
  getDb();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview and Firebase Auth popups
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/robots.txt', (req, res) => {
    const host = req.get('host');
    const origin = host ? `${req.protocol}://${host}` : '';
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /account',
      'Disallow: /auth',
      'Disallow: /reset-password',
      'Disallow: /bag',
      'Disallow: /checkout',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin ? `${origin}/sitemap.xml` : '/sitemap.xml'}`,
    ];
    res.type('text/plain').send(lines.join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const host = req.get('host');
    const baseUrl = host ? `${req.protocol}://${host}` : 'https://maisonshamima.com';
    const staticRoutes = [
      '/',
      '/shop',
      '/new-arrivals',
      '/our-story',
      '/craftsmanship',
      '/bespoke',
      '/contact',
      '/shipping-returns',
      '/privacy',
      '/terms',
    ];
    const collectionRoutes = COLLECTIONS.map((c) => `/collections/${c.slug}`);
    const productRoutes = listStorefrontProducts().map((p) => `/product/${p.slug}`);
    const allRoutes = [...staticRoutes, ...collectionRoutes, ...productRoutes];
    const xmlEscape = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    const urlsXml = allRoutes
      .map(
        (route) =>
          `  <url>\n    <loc>${xmlEscape(`${baseUrl}${route}`)}</loc>\n    <changefreq>${route === '/' || route === '/shop' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`
      )
      .join('\n');
    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`);
  });

  // Public AI recolouring configuration (no secrets)
  app.get('/api/recolour/config', (_req, res) => {
    res.json({ ok: true, config: getConfigSnapshot() });
  });

  // Public cache lookup for a product image + shade + region
  app.get('/api/recolour/cached', (req, res) => {
    const productSlug = String(req.query.productSlug || '').trim();
    const imageUrl = String(req.query.imageUrl || '').trim();
    const colourCode = String(req.query.colourCode || '').trim().toLowerCase();
    const garmentRegion = String(req.query.garmentRegion || 'entire-silhouette').trim();

    if (!productSlug || !imageUrl || !isValidHex(colourCode)) {
      res.status(400).json({ ok: false, error: 'Invalid cache query parameters.' });
      return;
    }

    const cacheKey = `${productSlug}::${imageUrl}::${colourCode}::${garmentRegion}`;
    const previewId = state.cacheIndex[cacheKey];
    const found = previewId
      ? state.previews.find((p) => p.id === previewId && p.approvalStatus !== 'rejected')
      : undefined;

    if (!found) {
      res.json({ ok: true, hit: false });
      return;
    }

    res.json({ ok: true, hit: true, preview: found });
  });

  // Main AI Garment Recolouring Endpoint (strictly server-side @google/genai)
  app.post('/api/recolour/generate', async (req, res) => {
    try {
      ensureDailyCounterCurrent();

      if (!state.enabled) {
        res.status(403).json({
          ok: false,
          code: 'RECOLOUR_DISABLED',
          error: 'AI fabric recolouring is currently disabled by the Maison Atelier.',
        });
        return;
      }

      const body = (req.body || {}) as {
        productSlug?: string;
        productName?: string;
        imageUrl?: string;
        colourName?: string;
        colourCode?: string;
        garmentRegion?: string;
        isCustomColour?: boolean;
      };

      const productSlug = String(body.productSlug || '').trim();
      const productName = String(body.productName || '').trim().slice(0, 140);
      const imageUrlRaw = String(body.imageUrl || '').trim();
      const colourName = String(body.colourName || '').trim().slice(0, 60);
      const colourCode = String(body.colourCode || '').trim();
      const garmentRegion = VALID_REGIONS.has(String(body.garmentRegion))
        ? (String(body.garmentRegion) as GarmentRegionId)
        : 'entire-silhouette';
      const isCustomColour = Boolean(body.isCustomColour);

      if (!productSlug || !productName || !colourName || !isValidHex(colourCode)) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_INPUT',
          error: 'Please provide valid garment details, colour name, and 6-digit hex code.',
        });
        return;
      }

      const validatedUrl = validateAllowedImageUrl(imageUrlRaw);
      if (!validatedUrl) {
        res.status(400).json({
          ok: false,
          code: 'INVALID_IMAGE_URL',
          error: 'Only verified Maison Shamima CDN photographs may be recoloured.',
        });
        return;
      }

      if (isCustomColour && !state.allowCustomColours) {
        res.status(403).json({
          ok: false,
          code: 'CUSTOM_COLOURS_DISABLED',
          error: 'Custom shade previews are currently paused by the Atelier.',
        });
        return;
      }

      if (!isCustomColour) {
        if (
          state.enabledColourNames.length > 0 &&
          !state.enabledColourNames.includes(colourName)
        ) {
          res.status(403).json({
            ok: false,
            code: 'COLOUR_UNAVAILABLE',
            error: `${colourName} is currently disabled in the colour library.`,
          });
          return;
        }
        const productRule = state.productAllowedColours[productSlug];
        if (Array.isArray(productRule) && productRule.length > 0 && !productRule.includes(colourName)) {
          res.status(403).json({
            ok: false,
            code: 'PRODUCT_COLOUR_RESTRICTED',
            error: `${colourName} is not enabled for this silhouette.`,
          });
          return;
        }
      }

      // Check cache BEFORE checking rate limit or requiring live API
      const cacheKey = `${productSlug}::${validatedUrl.normalized}::${colourCode.toLowerCase()}::${garmentRegion}`;
      const existingId = state.cacheIndex[cacheKey];
      if (existingId) {
        const cached = state.previews.find((p) => p.id === existingId);
        if (cached) {
          if (cached.approvalStatus === 'rejected') {
            res.status(403).json({
              ok: false,
              code: 'PREVIEW_REJECTED',
              error: 'This custom colour request was declined by the Atelier.',
            });
            return;
          }
          res.json({ ok: true, cached: true, preview: cached });
          return;
        }
      }

      // Honest check for configured & billing-enabled Gemini API key
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        res.status(200).json({
          ok: false,
          code: 'AI_SERVICE_UNCONFIGURED',
          aiConfigured: false,
          error:
            'AI Garment Recolouring requires a billing-enabled GEMINI_API_KEY in server environment secrets. Showing verified original photograph.',
        });
        return;
      }

      if (billingBlockedKeyHash === keyFingerprint(apiKey)) {
        res.status(200).json({
          ok: false,
          code: 'AI_BILLING_REQUIRED',
          aiConfigured: false,
          error:
            'AI Garment Recolouring requires a billing-enabled GEMINI_API_KEY in server Settings > Secrets. Verified original photograph preserved.',
        });
        return;
      }

      // Enforce global daily limit
      if (state.dailyUsageCount >= state.dailyLimit) {
        res.status(429).json({
          ok: false,
          code: 'DAILY_CAP_REACHED',
          error: 'Daily Atelier AI preview limit reached. Please enquire via WhatsApp concierge.',
        });
        return;
      }

      // Enforce per-IP hourly sliding window rate limit
      const clientIp = getClientIp(req);
      const now = Date.now();
      const recentTimestamps = (ipRequestLog.get(clientIp) ?? []).filter(
        (ts) => now - ts < 3600_000
      );
      if (recentTimestamps.length >= state.hourlyRateLimit) {
        res.status(429).json({
          ok: false,
          code: 'RATE_LIMITED',
          error: `Hourly preview limit (${state.hourlyRateLimit}/hr) reached for your session. You may continue switching cached shades or enquire on WhatsApp.`,
        });
        return;
      }

      // Download allowlisted CDN image & validate bytes/mime
      const sourceImage = await fetchAllowlistedImageBase64(validatedUrl);
      const promptText = buildRecolourPrompt({
        productName,
        colourName,
        colourCode,
        garmentRegion,
      });

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: state.model,
        contents: {
          parts: [
            {
              inlineData: {
                data: sourceImage.base64,
                mimeType: sourceImage.mimeType,
              },
            },
            {
              text: promptText,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: '3:4',
            ...(state.model === 'gemini-nano-banana-2.1' ? { imageSize: '1K' } : {}),
          },
        },
      });

      let outputBase64 = '';
      let outputMime = 'image/png';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          outputBase64 = part.inlineData.data;
          const candidateMime = (part.inlineData.mimeType || 'image/png').split(';')[0].trim().toLowerCase();
          outputMime = ALLOWED_IMAGE_MIMES.has(candidateMime) ? candidateMime : 'image/png';
          break;
        }
      }

      if (!outputBase64) {
        res.status(502).json({
          ok: false,
          code: 'EMPTY_MODEL_OUTPUT',
          error: 'The AI image service did not return a recoloured photograph. Original photograph preserved.',
        });
        return;
      }

      recentTimestamps.push(now);
      ipRequestLog.set(clientIp, recentTimestamps);
      state.dailyUsageCount += 1;

      const previewId = crypto.randomBytes(8).toString('hex');
      const reference = `PRV-${crypto.randomInt(1000, 9999)}`;
      const record: GeneratedPreviewRecord = {
        id: previewId,
        reference,
        productSlug,
        productName,
        originalImageUrl: validatedUrl.normalized,
        previewDataUrl: `data:${outputMime};base64,${outputBase64}`,
        colourName,
        colourCode: colourCode.toUpperCase(),
        garmentRegion,
        isCustomColour,
        approvalStatus: isCustomColour ? 'pending' : 'approved',
        model: state.model,
        createdAt: new Date().toISOString(),
      };

      state.previews.unshift(record);
      // Retain up to 80 recent previews on disk to keep local store bounded
      if (state.previews.length > 80) {
        const removed = state.previews.splice(80);
        const removedIds = new Set(removed.map((r) => r.id));
        for (const [key, val] of Object.entries(state.cacheIndex)) {
          if (removedIds.has(val)) delete state.cacheIndex[key];
        }
      }
      state.cacheIndex[cacheKey] = previewId;
      saveStore(state);

      res.json({ ok: true, cached: false, preview: record });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const isBillingOrFreeTier =
        rawMsg.includes('generate_content_free_tier_requests') ||
        rawMsg.includes('limit: 0') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('billing');
      const isRateOrQuota =
        !isBillingOrFreeTier &&
        (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429'));

      if (isBillingOrFreeTier) {
        const apiKey = process.env.GEMINI_API_KEY?.trim();
        if (apiKey) {
          billingBlockedKeyHash = keyFingerprint(apiKey);
        }
        res.status(200).json({
          ok: false,
          code: 'AI_BILLING_REQUIRED',
          aiConfigured: false,
          error:
            'AI Garment Recolouring requires a billing-enabled GEMINI_API_KEY in server Settings > Secrets. Verified original photograph preserved.',
        });
        return;
      }

      if (isRateOrQuota) {
        res.status(429).json({
          ok: false,
          code: 'UPSTREAM_QUOTA_REACHED',
          error:
            'The AI image service is temporarily busy. Please try again shortly or enquire via WhatsApp concierge.',
        });
        return;
      }

      res.status(502).json({
        ok: false,
        code: 'GENERATION_FAILED',
        error:
          'Unable to generate an AI fabric preview at this moment. Verified original photograph preserved.',
      });
    }
  });

  // Admin Session Status (never exposes secrets)
  app.get('/api/recolour/admin/status', (req, res) => {
    const auth = req.header('authorization') ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(auth);
    const authenticated = Boolean(match && verifyAdminToken(match[1]));
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const authMode = hasEnvPasscode
      ? 'configured-env'
      : state.adminCredential
        ? 'claimed'
        : 'needs-claim';

    res.json({
      ok: true,
      authenticated,
      authMode,
    });
  });

  // One-time Admin Passcode Claim (only unlocked when ADMIN_PASSCODE env is unset & unclaimed)
  app.post('/api/recolour/admin/claim', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('admin-auth', clientIp, 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many authentication attempts. Please try again later.' });
      return;
    }
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(409).json({ ok: false, error: 'Admin passcode is managed via server environment.' });
      return;
    }
    if (state.adminCredential) {
      res.status(409).json({ ok: false, error: 'Atelier admin passcode is already claimed.' });
      return;
    }
    const passcode = String((req.body as { passcode?: string })?.passcode || '').trim();
    if (passcode.length < 8) {
      res.status(400).json({ ok: false, error: 'Passcode must be at least 8 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    state.adminCredential = {
      salt,
      hashHex: hashPasscode(passcode, salt),
    };
    saveStore(state);
    res.json({ ok: true, token: issueAdminToken() });
  });

  // Admin Sign In
  app.post('/api/recolour/admin/login', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('admin-auth', clientIp, 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many authentication attempts. Please try again later.' });
      return;
    }
    const passcode = String((req.body as { passcode?: string })?.passcode || '').trim();
    if (!verifyPasscode(passcode)) {
      res.status(401).json({ ok: false, error: 'Invalid Atelier passcode.' });
      return;
    }
    res.json({ ok: true, token: issueAdminToken() });
  });

  // Protected Admin Config Update
  app.put('/api/recolour/admin/settings', requireAdminAuth, (req, res) => {
    const patch = (req.body || {}) as Partial<{
      enabled: boolean;
      allowCustomColours: boolean;
      model: RecolourModelId;
      hourlyRateLimit: number;
      dailyLimit: number;
      enabledColourNames: string[];
      productAllowedColours: Record<string, string[]>;
    }>;

    if (typeof patch.enabled === 'boolean') state.enabled = patch.enabled;
    if (typeof patch.allowCustomColours === 'boolean') {
      state.allowCustomColours = patch.allowCustomColours;
    }
    if (patch.model && VALID_MODELS.has(patch.model)) {
      state.model = patch.model;
    }
    if (typeof patch.hourlyRateLimit === 'number') {
      state.hourlyRateLimit = Math.min(200, Math.max(1, Math.round(patch.hourlyRateLimit)));
    }
    if (typeof patch.dailyLimit === 'number') {
      state.dailyLimit = Math.min(5000, Math.max(1, Math.round(patch.dailyLimit)));
    }
    if (Array.isArray(patch.enabledColourNames)) {
      const allowedSet = new Set(CANONICAL_RECOLOUR_SHADES.map((s) => s.name));
      state.enabledColourNames = patch.enabledColourNames.filter((n) => allowedSet.has(n));
    }
    if (patch.productAllowedColours && typeof patch.productAllowedColours === 'object') {
      const cleaned: Record<string, string[]> = {};
      for (const [slug, cols] of Object.entries(patch.productAllowedColours)) {
        if (Array.isArray(cols)) {
          cleaned[slug.slice(0, 120)] = cols.map((c) => String(c).slice(0, 60));
        }
      }
      state.productAllowedColours = cleaned;
    }

    saveStore(state);
    res.json({ ok: true, config: getConfigSnapshot() });
  });

  // Protected Admin Previews List
  app.get('/api/recolour/admin/previews', requireAdminAuth, (_req, res) => {
    res.json({ ok: true, previews: state.previews });
  });

  // Protected Admin Approve / Reject Generated Preview or Custom Colour Request
  app.patch('/api/recolour/admin/previews/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id || '');
    const body = (req.body || {}) as {
      approvalStatus?: 'pending' | 'approved' | 'rejected';
      reviewerNote?: string;
    };
    const item = state.previews.find((p) => p.id === id);
    if (!item) {
      res.status(404).json({ ok: false, error: 'Preview record not found.' });
      return;
    }
    if (
      body.approvalStatus === 'approved' ||
      body.approvalStatus === 'rejected' ||
      body.approvalStatus === 'pending'
    ) {
      item.approvalStatus = body.approvalStatus;
    }
    if (typeof body.reviewerNote === 'string') {
      item.reviewerNote = body.reviewerNote.trim().slice(0, 300);
    }
    saveStore(state);
    res.json({ ok: true, preview: item });
  });

  // ---------------------------------------------------------------------------
  // Video Campaign & Atelier Showcase CMS APIs
  // ---------------------------------------------------------------------------
  fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  app.use(
    '/assets/uploads',
    express.static(LOCAL_UPLOADS_DIR, {
      maxAge: '7d',
      dotfiles: 'ignore',
      index: false,
    })
  );

  // Public video configuration (enabled items sorted by displayOrder)
  app.get('/api/videos/config', (_req, res) => {
    const enabledItems = [...videoState.items]
      .filter((item) => item.enabled)
      .sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({
      ok: true,
      config: {
        hero: videoState.hero,
        craftsmanship: videoState.craftsmanship,
        items: enabledItems,
      },
    });
  });

  // Protected Admin full video list (includes disabled slots & placeholders)
  app.get('/api/videos/admin/list', requireAdminAuth, (_req, res) => {
    const sortedItems = [...videoState.items].sort((a, b) => a.displayOrder - b.displayOrder);
    res.json({
      ok: true,
      config: {
        hero: videoState.hero,
        craftsmanship: videoState.craftsmanship,
        items: sortedItems,
      },
    });
  });

  // Protected Admin binary upload for MP4/WebM video or JPG/PNG/WebP thumbnail
  app.post(
    '/api/videos/admin/upload',
    requireAdminAuth,
    express.raw({
      type: ['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'],
      limit: '30mb',
    }),
    (req, res) => {
      const kind = req.header('x-upload-kind') === 'image' ? 'image' : 'video';
      const bodyBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const maxSize = kind === 'image' ? 5 * 1024 * 1024 : 30 * 1024 * 1024;
      if (bodyBuf.byteLength === 0 || bodyBuf.byteLength > maxSize) {
        res.status(400).json({
          ok: false,
          error:
            kind === 'image'
              ? 'Thumbnail must be between 1 B and 5 MB.'
              : 'Video file must be between 1 B and 30 MB.',
        });
        return;
      }

      const detected = detectUploadedMedia(bodyBuf, kind);
      if (!detected) {
        res.status(400).json({
          ok: false,
          error:
            kind === 'image'
              ? 'Unsupported thumbnail format. Please upload JPG, PNG, or WebP.'
              : 'Unsupported video format. Please upload a valid MP4 or WebM file.',
        });
        return;
      }

      const filename = `${kind}-${crypto.randomBytes(10).toString('hex')}.${detected.ext}`;
      const targetPath = path.resolve(LOCAL_UPLOADS_DIR, filename);
      if (!targetPath.startsWith(LOCAL_UPLOADS_DIR + path.sep)) {
        res.status(400).json({ ok: false, error: 'Invalid upload destination.' });
        return;
      }
      fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
      fs.writeFileSync(targetPath, bodyBuf);

      res.json({
        ok: true,
        url: `/assets/uploads/${filename}`,
        mimeType: detected.mimeType,
        bytes: bodyBuf.byteLength,
      });
    }
  );

  // Protected Admin update hero / craftsmanship / showcase video items
  app.put('/api/videos/admin/settings', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as Partial<{
      hero: Partial<HeroVideoConfig>;
      craftsmanship: Partial<CraftsmanshipVideoConfig>;
      items: Partial<ShowcaseVideoItem>[];
    }>;

    if (body.hero && typeof body.hero === 'object') {
      const h = body.hero;
      const nextHero: HeroVideoConfig = { ...videoState.hero };
      if (typeof h.enabled === 'boolean') nextHero.enabled = h.enabled;
      if (typeof h.selectedVideoId === 'string') {
        nextHero.selectedVideoId = h.selectedVideoId.trim().slice(0, 80) || 'campaign-default';
      }
      if (typeof h.headline === 'string' && h.headline.trim()) {
        nextHero.headline = h.headline.trim().slice(0, 80);
      }
      if (typeof h.tagline === 'string' && h.tagline.trim()) {
        nextHero.tagline = h.tagline.trim().slice(0, 140);
      }
      const dVid = validateMediaUrl(h.desktopVideoUrl, true);
      if (dVid) nextHero.desktopVideoUrl = dVid;
      const dWebm = validateMediaUrl(h.desktopWebmUrl, true);
      if (dWebm !== null) nextHero.desktopWebmUrl = dWebm || undefined;
      const dPoster = validateMediaUrl(h.desktopPosterUrl, true);
      if (dPoster) nextHero.desktopPosterUrl = dPoster;
      const mVid = validateMediaUrl(h.mobileVideoUrl, true);
      if (mVid) nextHero.mobileVideoUrl = mVid;
      const mWebm = validateMediaUrl(h.mobileWebmUrl, true);
      if (mWebm !== null) nextHero.mobileWebmUrl = mWebm || undefined;
      const mPoster = validateMediaUrl(h.mobilePosterUrl, true);
      if (mPoster) nextHero.mobilePosterUrl = mPoster;
      videoState.hero = nextHero;
    }

    if (body.craftsmanship && typeof body.craftsmanship === 'object') {
      const c = body.craftsmanship;
      const nextCraft: CraftsmanshipVideoConfig = { ...videoState.craftsmanship };
      if (typeof c.enabled === 'boolean') nextCraft.enabled = c.enabled;
      if (c.title?.en) {
        nextCraft.title = {
          en: String(c.title.en).trim().slice(0, 120),
          ar: String(c.title.ar || c.title.en).trim().slice(0, 120),
        };
      }
      if (c.description?.en) {
        nextCraft.description = {
          en: String(c.description.en).trim().slice(0, 500),
          ar: String(c.description.ar || c.description.en).trim().slice(0, 500),
        };
      }
      if (typeof c.captionText === 'string') {
        nextCraft.captionText = c.captionText.trim().slice(0, 300);
      }
      const cVid = validateMediaUrl(c.videoUrl, true);
      if (cVid) nextCraft.videoUrl = cVid;
      const cWebm = validateMediaUrl(c.webmUrl, true);
      if (cWebm !== null) nextCraft.webmUrl = cWebm || undefined;
      const cPoster = validateMediaUrl(c.posterUrl, true);
      if (cPoster) nextCraft.posterUrl = cPoster;
      videoState.craftsmanship = nextCraft;
    }

    if (Array.isArray(body.items)) {
      const cleaned: ShowcaseVideoItem[] = [];
      for (let i = 0; i < Math.min(body.items.length, 40); i += 1) {
        const rawItem = body.items[i];
        if (!rawItem || typeof rawItem !== 'object') continue;
        const existing = videoState.items.find((x) => x.id === rawItem.id);
        const category =
          rawItem.category && VALID_VIDEO_CATEGORIES.has(rawItem.category)
            ? rawItem.category
            : existing?.category || 'signature-abaya';
        const vUrl = validateMediaUrl(rawItem.videoUrl, true);
        const wUrl = validateMediaUrl(rawItem.webmUrl, true);
        const pUrl = validateMediaUrl(rawItem.posterUrl, true);
        const isPlaceholder =
          typeof rawItem.isPlaceholder === 'boolean'
            ? rawItem.isPlaceholder
            : !vUrl;

        cleaned.push({
          id:
            typeof rawItem.id === 'string' && /^[a-z0-9_-]{2,80}$/i.test(rawItem.id)
              ? rawItem.id
              : existing?.id || `film-${crypto.randomBytes(4).toString('hex')}`,
          number: String(i + 1).padStart(2, '0'),
          category,
          title: {
            en: String(rawItem.title?.en || existing?.title.en || 'Untitled Film')
              .trim()
              .slice(0, 120),
            ar: String(
              rawItem.title?.ar ||
                existing?.title.ar ||
                rawItem.title?.en ||
                'فيلم غير معنون'
            )
              .trim()
              .slice(0, 120),
          },
          subtitle: {
            en: String(rawItem.subtitle?.en || existing?.subtitle.en || 'Maison Shamima Couture')
              .trim()
              .slice(0, 140),
            ar: String(
              rawItem.subtitle?.ar ||
                existing?.subtitle.ar ||
                rawItem.subtitle?.en ||
                'أزياء ميزون شميمة'
            )
              .trim()
              .slice(0, 140),
          },
          description: {
            en: String(rawItem.description?.en || existing?.description.en || '')
              .trim()
              .slice(0, 500),
            ar: String(
              rawItem.description?.ar ||
                existing?.description.ar ||
                rawItem.description?.en ||
                ''
            )
              .trim()
              .slice(0, 500),
          },
          captionText: String(rawItem.captionText ?? existing?.captionText ?? '')
            .trim()
            .slice(0, 300),
          videoUrl: vUrl ?? existing?.videoUrl ?? '',
          webmUrl: wUrl === '' ? undefined : wUrl ?? existing?.webmUrl,
          posterUrl:
            pUrl || existing?.posterUrl || '/assets/video-posters/noir-yalwa-lace.jpg',
          duration: String(rawItem.duration || existing?.duration || '0:12')
            .trim()
            .slice(0, 12),
          displayOrder:
            typeof rawItem.displayOrder === 'number' && Number.isFinite(rawItem.displayOrder)
              ? Math.max(1, Math.min(999, Math.round(rawItem.displayOrder)))
              : i + 1,
          enabled: typeof rawItem.enabled === 'boolean' ? rawItem.enabled : true,
          isPlaceholder,
          collectionLink: validateAppRoute(
            rawItem.collectionLink || existing?.collectionLink || '/shop'
          ),
          collectionLabel: {
            en: String(
              rawItem.collectionLabel?.en || existing?.collectionLabel.en || 'Explore Collection'
            )
              .trim()
              .slice(0, 80),
            ar: String(
              rawItem.collectionLabel?.ar ||
                existing?.collectionLabel.ar ||
                'استكشفي المجموعة'
            )
              .trim()
              .slice(0, 80),
          },
        });
      }
      if (cleaned.length > 0) {
        videoState.items = cleaned.sort((a, b) => a.displayOrder - b.displayOrder);
      }
    }

    saveVideoState(videoState);
    res.json({ ok: true, config: videoState });
  });

  // Protected Admin create a new video item or campaign shoot placeholder
  app.post('/api/videos/admin/items', requireAdminAuth, (req, res) => {
    const body = (req.body || {}) as Partial<ShowcaseVideoItem>;
    const nextOrder =
      videoState.items.reduce((acc, item) => Math.max(acc, item.displayOrder), 0) + 1;
    const category =
      body.category && VALID_VIDEO_CATEGORIES.has(body.category)
        ? body.category
        : 'signature-abaya';
    const vUrl = validateMediaUrl(body.videoUrl, true) || '';
    const wUrl = validateMediaUrl(body.webmUrl, true) || undefined;
    const pUrl =
      validateMediaUrl(body.posterUrl, true) || '/assets/videos/hero-campaign-poster.jpg';

    const newItem: ShowcaseVideoItem = {
      id: `film-${crypto.randomBytes(4).toString('hex')}`,
      number: String(nextOrder).padStart(2, '0'),
      category,
      title: {
        en: String(body.title?.en || 'New Campaign Chapter').trim().slice(0, 120),
        ar: String(body.title?.ar || body.title?.en || 'فصل حملة جديد').trim().slice(0, 120),
      },
      subtitle: {
        en: String(body.subtitle?.en || 'Maison Shamima Couture').trim().slice(0, 140),
        ar: String(body.subtitle?.ar || body.subtitle?.en || 'أزياء ميزون شميمة')
          .trim()
          .slice(0, 140),
      },
      description: {
        en: String(body.description?.en || '').trim().slice(0, 500),
        ar: String(body.description?.ar || body.description?.en || '').trim().slice(0, 500),
      },
      captionText: String(body.captionText || '').trim().slice(0, 300),
      videoUrl: vUrl,
      webmUrl: wUrl,
      posterUrl: pUrl,
      duration: String(body.duration || '—').trim().slice(0, 12),
      displayOrder: nextOrder,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : true,
      isPlaceholder: !vUrl || Boolean(body.isPlaceholder),
      collectionLink: validateAppRoute(body.collectionLink || '/shop'),
      collectionLabel: {
        en: String(body.collectionLabel?.en || 'Explore Collection').trim().slice(0, 80),
        ar: String(body.collectionLabel?.ar || 'استكشفي المجموعة').trim().slice(0, 80),
      },
    };

    videoState.items.push(newItem);
    saveVideoState(videoState);
    res.status(201).json({ ok: true, item: newItem, config: videoState });
  });

  // Protected Admin delete a custom showcase item
  app.delete('/api/videos/admin/items/:id', requireAdminAuth, (req, res) => {
    const id = String(req.params.id || '').trim();
    const before = videoState.items.length;
    videoState.items = videoState.items.filter((item) => item.id !== id);
    if (videoState.items.length === before) {
      res.status(404).json({ ok: false, error: 'Video entry not found.' });
      return;
    }
    if (videoState.hero.selectedVideoId === id) {
      videoState.hero.selectedVideoId = 'campaign-default';
    }
    videoState.items.forEach((item, idx) => {
      item.displayOrder = idx + 1;
      item.number = String(idx + 1).padStart(2, '0');
    });
    saveVideoState(videoState);
    res.json({ ok: true, config: videoState });
  });

  // ---------------------------------------------------------------------------
  // Conversion & Video Analytics APIs
  // ---------------------------------------------------------------------------
  app.post('/api/analytics/event', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('analytics', clientIp, 120, 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Analytics rate limit exceeded.' });
      return;
    }
    const body = (req.body || {}) as {
      eventType?: unknown;
      metadata?: unknown;
    };
    const rawType = typeof body.eventType === 'string' ? body.eventType.trim() : '';
    if (!ANALYTICS_EVENT_SET.has(rawType)) {
      res.status(400).json({ ok: false, error: 'Unsupported analytics event type.' });
      return;
    }
    const eventType = rawType as AnalyticsEventName;
    const cleanedMeta: Record<string, string> = {};
    if (body.metadata && typeof body.metadata === 'object' && !Array.isArray(body.metadata)) {
      const entries = Object.entries(body.metadata as Record<string, unknown>).slice(0, 6);
      for (const [k, v] of entries) {
        const cleanKey = String(k || '')
          .replace(/[^a-z0-9_-]/gi, '')
          .slice(0, 32);
        if (!cleanKey) continue;
        cleanedMeta[cleanKey] = String(v ?? '').trim().slice(0, 100);
      }
    }

    analyticsState.counts[eventType] = (analyticsState.counts[eventType] ?? 0) + 1;

    const productSlug = cleanedMeta.slug;
    if (productSlug) {
      const entry = analyticsState.topProducts[productSlug] ?? {
        views: 0,
        adds: 0,
        wishlists: 0,
      };
      if (eventType === 'product_view') entry.views += 1;
      if (eventType === 'add_to_bag') entry.adds += 1;
      if (eventType === 'wishlist_add') entry.wishlists += 1;
      analyticsState.topProducts[productSlug] = entry;
    }

    const filmKey = cleanedMeta.filmId || cleanedMeta.slug;
    if (filmKey && (eventType === 'video_view' || eventType === 'video_complete')) {
      const entry = analyticsState.topFilms[filmKey] ?? {
        title: cleanedMeta.title || filmKey,
        views: 0,
        completes: 0,
      };
      if (cleanedMeta.title) entry.title = cleanedMeta.title;
      if (eventType === 'video_view') entry.views += 1;
      if (eventType === 'video_complete') entry.completes += 1;
      analyticsState.topFilms[filmKey] = entry;
    }

    analyticsState.recentEvents.unshift({
      id: crypto.randomBytes(6).toString('hex'),
      eventType,
      metadata: cleanedMeta,
      createdAt: new Date().toISOString(),
    });
    if (analyticsState.recentEvents.length > 50) {
      analyticsState.recentEvents.length = 50;
    }

    saveAnalyticsState(analyticsState);
    res.json({ ok: true });
  });

  app.get('/api/analytics/admin/summary', requireAdminAuth, (_req, res) => {
    const totalEvents = Object.values(analyticsState.counts).reduce((sum, n) => sum + n, 0);
    const topProducts = Object.entries(analyticsState.topProducts)
      .map(([slug, stats]) => ({ slug, ...stats }))
      .sort((a, b) => b.adds * 3 + b.views - (a.adds * 3 + a.views))
      .slice(0, 8);
    const topFilms = Object.entries(analyticsState.topFilms)
      .map(([filmId, stats]) => ({ filmId, ...stats }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);

    res.json({
      ok: true,
      summary: {
        totalEvents,
        counts: analyticsState.counts,
        topProducts,
        topFilms,
        recentEvents: analyticsState.recentEvents.slice(0, 20),
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Relational Storefront, Auth & Admin Panel API Routes
  // ---------------------------------------------------------------------------
  registerStoreAndAdminRoutes(app, {
    sessionSecret: SESSION_SECRET,
    checkRateLimit,
    getClientIp,
    detectUploadedMedia,
    localUploadsDir: LOCAL_UPLOADS_DIR,
  });

  // ---------------------------------------------------------------------------
  // Storefront Correspondence Newsletter Subscription API
  // ---------------------------------------------------------------------------
  app.post('/api/storefront/newsletter', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('newsletter', clientIp, 10, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many subscription attempts. Please wait a few minutes.',
      });
      return;
    }

    const body = (req.body || {}) as {
      email?: unknown;
      regionCode?: unknown;
      lang?: unknown;
    };
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    if (!ORDER_EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }

    const rawRegion = String(body.regionCode ?? 'GLOBAL').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const regionCode = (rawRegion || 'GLOBAL').slice(0, 12);
    const lang = body.lang === 'ar' ? 'ar' : 'en';
    const now = new Date().toISOString();

    try {
      const db = getDb();
      const existing = db
        .prepare('SELECT id FROM newsletter_subscribers WHERE lower(email) = lower(?) LIMIT 1')
        .get(email) as { id: string } | undefined;

      if (existing) {
        db.prepare('UPDATE newsletter_subscribers SET region_code = ?, lang = ? WHERE id = ?').run(
          regionCode,
          lang,
          existing.id
        );
        res.json({ ok: true, alreadySubscribed: true });
        return;
      }

      db.prepare(
        `INSERT INTO newsletter_subscribers (id, email, region_code, lang, created_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(`sub-${crypto.randomBytes(6).toString('hex')}`, email, regionCode, lang, now);

      analyticsState.counts.newsletter_subscribe =
        (analyticsState.counts.newsletter_subscribe ?? 0) + 1;
      saveAnalyticsState(analyticsState);

      res.status(201).json({ ok: true, alreadySubscribed: false });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to record your subscription at this time.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Public Client Order Tracking Lookup API (Reference + Matching Email)
  // ---------------------------------------------------------------------------
  app.post('/api/orders/lookup', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('order-lookup', clientIp, 12, 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many tracking requests. Please wait a moment and try again.',
      });
      return;
    }

    const body = (req.body || {}) as {
      reference?: unknown;
      email?: unknown;
    };
    const reference = String(body.reference ?? '').trim().toUpperCase().slice(0, 48);
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);

    if (!/^[A-Z0-9-]{6,40}$/.test(reference)) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid Maison Shamima order reference.',
      });
      return;
    }
    if (!ORDER_EMAIL_REGEX.test(email)) {
      res.status(400).json({
        ok: false,
        error: 'Please enter the email address associated with this order.',
      });
      return;
    }

    try {
      const db = getDb();
      const row = db
        .prepare(
          `SELECT o.*, st.courier_name, st.tracking_number, st.delivery_status,
                  st.estimated_dispatch, st.shipped_at, st.delivered_at
           FROM orders o
           LEFT JOIN shipping_tracking st ON st.order_id = o.id
           WHERE upper(o.reference) = upper(?)
           LIMIT 1`
        )
        .get(reference) as Record<string, unknown> | undefined;

      if (!row) {
        res.status(404).json({
          ok: false,
          error: 'No matching order was found for that reference and email address.',
        });
        return;
      }

      let customerSnapshot: { email?: string; city?: string; country?: string } = {};
      try {
        customerSnapshot = JSON.parse(String(row.customer_snapshot_json || '{}'));
      } catch {
        customerSnapshot = {};
      }

      if (String(customerSnapshot.email ?? '').trim().toLowerCase() !== email) {
        res.status(404).json({
          ok: false,
          error: 'No matching order was found for that reference and email address.',
        });
        return;
      }

      const itemRows = db
        .prepare('SELECT slug, product_name, size, qty, colour, colour_code, unit_price_usd, line_total_usd FROM order_items WHERE order_id = ?')
        .all(String(row.id)) as Array<Record<string, unknown>>;

      res.json({
        ok: true,
        order: {
          reference: String(row.reference),
          createdAt: String(row.created_at),
          status: String(row.status),
          paymentStatus: String(row.payment_status),
          paymentMethod: String(row.payment_method),
          currencyCode: String(row.currency_code),
          subtotalUsd: Number(row.subtotal_usd ?? 0),
          discountAmountUsd: Number(row.discount_amount_usd ?? 0),
          totalUsd: Number(row.total_usd ?? 0),
          formattedTotal: String(row.formatted_total ?? ''),
          destination: {
            city: String(customerSnapshot.city ?? ''),
            country: String(customerSnapshot.country ?? ''),
          },
          tracking: {
            courierName: String(row.courier_name ?? ''),
            trackingNumber: String(row.tracking_number ?? ''),
            deliveryStatus: String(row.delivery_status ?? row.status ?? 'confirmed'),
            estimatedDispatch: String(row.estimated_dispatch ?? ''),
            shippedAt: String(row.shipped_at ?? ''),
            deliveredAt: String(row.delivered_at ?? ''),
          },
          items: itemRows.map((item) => ({
            slug: String(item.slug ?? ''),
            name: String(item.product_name ?? ''),
            size: String(item.size ?? ''),
            qty: Number(item.qty ?? 1),
            colour: String(item.colour ?? ''),
            colourCode: String(item.colour_code ?? '#E8DCC8'),
            unitPriceUsd: Number(item.unit_price_usd ?? 0),
            lineTotalUsd: Number(item.line_total_usd ?? 0),
          })),
        },
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to retrieve order tracking details at this time.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Direct Customer Order Placement API (Transactional SQLite + Stock + Discounts)
  // ---------------------------------------------------------------------------
  app.post('/api/orders', (req, res) => {
    const clientIp = getClientIp(req);
    if (!checkRateLimit('orders', clientIp, 15, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many order submissions from this connection. Please wait a few minutes or contact Private Client Concierge.',
      });
      return;
    }
    const body = (req.body || {}) as {
      customer?: {
        fullName?: unknown;
        email?: unknown;
        phone?: unknown;
        country?: unknown;
        city?: unknown;
        postalCode?: unknown;
        address?: unknown;
      };
      paymentMethod?: unknown;
      discountCode?: unknown;
      notes?: unknown;
      currencyCode?: unknown;
      items?: Array<{
        slug?: unknown;
        size?: unknown;
        qty?: unknown;
        colour?: unknown;
        colourCode?: unknown;
        customisationNote?: unknown;
      }>;
    };

    const fullName = String(body.customer?.fullName ?? '').trim().slice(0, 150);
    const email = String(body.customer?.email ?? '').trim().toLowerCase().slice(0, 254);
    const phone = String(body.customer?.phone ?? '').trim().slice(0, 64);
    const country = String(body.customer?.country ?? '').trim().slice(0, 120);
    const city = String(body.customer?.city ?? '').trim().slice(0, 120);
    const postalCode = String(body.customer?.postalCode ?? '').trim().slice(0, 40);
    const address = String(body.customer?.address ?? '').trim().slice(0, 500);
    const rawPayment = String(body.paymentMethod ?? '').trim();
    const paymentMethod = VALID_PAYMENT_METHODS.has(rawPayment)
      ? rawPayment
      : 'Private Concierge Invoice & Encrypted Card Link';
    const discountCode = String(body.discountCode ?? '').trim().toUpperCase().slice(0, 40);
    const notes = String(body.notes ?? '').trim().slice(0, 600);
    const rawCurrency = String(body.currencyCode ?? 'USD').trim().toUpperCase();
    const currencyCode: CurrencyCode = VALID_CURRENCY_SET.has(rawCurrency)
      ? (rawCurrency as CurrencyCode)
      : 'USD';

    if (!fullName || fullName.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter your full name.' });
      return;
    }
    if (!ORDER_EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (!phone || phone.length < 6) {
      res.status(400).json({ ok: false, error: 'Please provide a valid phone or WhatsApp number.' });
      return;
    }
    if (!country || !city || !address || address.length < 5) {
      res.status(400).json({
        ok: false,
        error: 'Please complete your shipping country, city, and delivery street address.',
      });
      return;
    }
    if (paymentMethod === 'Cash on Delivery (UAE & GCC)' && !isGccDestination(country)) {
      res.status(400).json({
        ok: false,
        error: 'Cash on Delivery is available exclusively within the UAE and GCC.',
      });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 30) {
      res.status(400).json({ ok: false, error: 'Your order requires at least one abaya piece.' });
      return;
    }

    try {
      const result = runInTransaction((db) => {
        const now = new Date().toISOString();
        const verifiedItems: DirectOrderLineItem[] = [];
        const requestedByProductId = new Map<string, number>();

        for (const rawLine of body.items || []) {
          const slug = String(rawLine?.slug ?? '').trim();
          const product = getDbProductBySlug(slug);
          if (!product || product.status === 'draft' || product.status === 'archived') {
            throw new Error(`Product "${slug}" is not currently available.`);
          }
          const size = String(rawLine?.size ?? '').trim().slice(0, 32);
          if (!size) {
            throw new Error(`Please select a size for ${product.name}.`);
          }
          const rawQty = Number(rawLine?.qty ?? 1);
          const qty = Number.isFinite(rawQty) ? Math.min(50, Math.max(1, Math.round(rawQty))) : 1;
          const nextTotalQtyForProduct = (requestedByProductId.get(product.id || product.slug) ?? 0) + qty;
          const availableStock = Number(product.stockQty ?? 0);
          if (product.status === 'out_of_stock' || availableStock < nextTotalQtyForProduct) {
            throw new Error(
              availableStock <= 0
                ? `${product.name} is currently out of stock.`
                : `Only ${availableStock} piece(s) of ${product.name} remain in atelier stock.`
            );
          }
          requestedByProductId.set(product.id || product.slug, nextTotalQtyForProduct);

          const colour =
            String(rawLine?.colour ?? product.colour).trim().slice(0, 80) || product.colour;
          const colourCode =
            String(rawLine?.colourCode ?? '#E8DCC8').trim().slice(0, 32) || '#E8DCC8';
          const customisationNote = String(rawLine?.customisationNote ?? '')
            .trim()
            .slice(0, 300);

          verifiedItems.push({
            productId: product.id,
            sku: product.sku,
            slug: product.slug,
            name: product.name,
            size,
            qty,
            colour,
            colourCode,
            unitPriceUsd: product.price,
            lineTotalUsd: product.price * qty,
            ...(customisationNote ? { customisationNote } : {}),
          });
        }

        const subtotalUsd = verifiedItems.reduce((sum, item) => sum + item.lineTotalUsd, 0);
        let appliedDiscountCode: string | null = null;
        let discountAmountUsd = 0;

        if (discountCode) {
          const dRow = db
            .prepare('SELECT * FROM discounts WHERE code = ? LIMIT 1')
            .get(discountCode) as Record<string, unknown> | undefined;
          if (!dRow || Number(dRow.is_active) !== 1) {
            throw new Error('Discount code not recognized or inactive.');
          }
          if (dRow.starts_at && String(dRow.starts_at) > now) {
            throw new Error('This privilege code is not active yet.');
          }
          if (dRow.expires_at && String(dRow.expires_at) < now) {
            throw new Error('This privilege code has expired.');
          }
          const usageLimit =
            dRow.usage_limit !== null && dRow.usage_limit !== undefined
              ? Number(dRow.usage_limit)
              : null;
          if (usageLimit !== null && Number(dRow.used_count || 0) >= usageLimit) {
            throw new Error('This privilege code has reached its redemption limit.');
          }
          const minOrder = Number(dRow.min_order_usd || 0);
          if (subtotalUsd < minOrder) {
            throw new Error(`Minimum order value of $${minOrder} USD is required for ${discountCode}.`);
          }
          const dType = String(dRow.discount_type);
          const dVal = Number(dRow.value || 0);
          discountAmountUsd =
            dType === 'percentage'
              ? Math.min(subtotalUsd, Math.round((subtotalUsd * dVal) / 100))
              : Math.min(subtotalUsd, dVal);
          appliedDiscountCode = String(dRow.code);
          db.prepare('UPDATE discounts SET used_count = used_count + 1, updated_at = ? WHERE id = ?').run(
            now,
            String(dRow.id)
          );
        }

        const totalUsd = Math.max(0, subtotalUsd - discountAmountUsd);
        const formattedTotal = formatCurrencyFromUSD(totalUsd, currencyCode);
        const orderId = `ord-${crypto.randomBytes(6).toString('hex')}`;
        const reference = `SHM-ORD-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${Date.now()
          .toString()
          .slice(-4)}`;

        // Upsert customer
        let existingCust = db
          .prepare('SELECT id FROM customers WHERE lower(email) = lower(?) LIMIT 1')
          .get(email) as { id: string } | undefined;
        let customerId = existingCust?.id;
        if (!customerId) {
          customerId = `cust-${crypto.randomBytes(6).toString('hex')}`;
          db.prepare(
            `INSERT INTO customers (id, email, full_name, phone, country, city, postal_code, address, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(customerId, email, fullName, phone, country, city, postalCode, address, now, now);
        } else {
          db.prepare(
            `UPDATE customers SET full_name = ?, phone = ?, country = ?, city = ?, postal_code = ?, address = ?, updated_at = ?
             WHERE id = ?`
          ).run(fullName, phone, country, city, postalCode, address, now, customerId);
        }

        const customerSnapshot = { fullName, email, phone, country, city, postalCode, address };
        db.prepare(
          `INSERT INTO orders (
            id, reference, customer_id, status, payment_status, payment_method,
            currency_code, discount_code, discount_amount_usd, subtotal_usd, total_usd,
            formatted_total, customer_snapshot_json, notes, created_at, updated_at
          ) VALUES (?, ?, ?, 'confirmed', 'awaiting_invoice', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          orderId,
          reference,
          customerId,
          paymentMethod,
          currencyCode,
          appliedDiscountCode,
          discountAmountUsd,
          subtotalUsd,
          totalUsd,
          formattedTotal,
          JSON.stringify(customerSnapshot),
          notes,
          now,
          now
        );

        const insertItem = db.prepare(
          `INSERT INTO order_items (id, order_id, product_id, slug, product_name, sku, size, qty, colour, colour_code, unit_price_usd, line_total_usd, customisation_note)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const item of verifiedItems) {
          insertItem.run(
            `oi-${crypto.randomBytes(6).toString('hex')}`,
            orderId,
            item.productId || null,
            item.slug,
            item.name,
            item.sku || '',
            item.size,
            item.qty,
            item.colour,
            item.colourCode,
            item.unitPriceUsd,
            item.lineTotalUsd,
            item.customisationNote || ''
          );
        }

        // Decrement inventory & log movements
        for (const [productId, deductQty] of requestedByProductId.entries()) {
          const inv = db
            .prepare(
              'SELECT id, stock_qty FROM inventory WHERE product_id = ? AND variant_id IS NULL LIMIT 1'
            )
            .get(productId) as { id: string; stock_qty: number } | undefined;
          if (inv) {
            const nextQty = Math.max(0, Number(inv.stock_qty) - deductQty);
            db.prepare('UPDATE inventory SET stock_qty = ?, updated_at = ? WHERE id = ?').run(
              nextQty,
              now,
              inv.id
            );
            db.prepare(
              `INSERT INTO inventory_movements (id, product_id, delta_qty, balance_after, reason, reference_id, actor_email, created_at)
               VALUES (?, ?, ?, ?, 'order_placed', ?, ?, ?)`
            ).run(
              `mov-${crypto.randomBytes(6).toString('hex')}`,
              productId,
              -deductQty,
              nextQty,
              reference,
              email,
              now
            );
            if (nextQty === 0) {
              db.prepare("UPDATE products SET status = 'out_of_stock', updated_at = ? WHERE id = ?").run(
                now,
                productId
              );
            }
          }
        }

        db.prepare(
          `INSERT INTO payments (id, order_id, method, status, amount_usd, currency_code, created_at, updated_at)
           VALUES (?, ?, ?, 'awaiting_invoice', ?, ?, ?, ?)`
        ).run(
          `pay-${crypto.randomBytes(6).toString('hex')}`,
          orderId,
          paymentMethod,
          totalUsd,
          currencyCode,
          now,
          now
        );

        db.prepare(
          `INSERT INTO shipping_tracking (id, order_id, delivery_status, updated_at)
           VALUES (?, ?, 'confirmed', ?)`
        ).run(`shp-${crypto.randomBytes(6).toString('hex')}`, orderId, now);

        const order: DirectOrderRecord = {
          id: orderId,
          reference,
          createdAt: now,
          status: 'confirmed',
          paymentStatus: 'awaiting_invoice',
          customer: customerSnapshot,
          paymentMethod,
          ...(notes ? { notes } : {}),
          currencyCode,
          subtotalUsd,
          discountCode: appliedDiscountCode,
          discountAmountUsd,
          totalUsd,
          formattedTotal,
          items: verifiedItems,
        };
        return order;
      });

      analyticsState.counts.order_enquiry = (analyticsState.counts.order_enquiry ?? 0) + 1;
      saveAnalyticsState(analyticsState);

      res.status(201).json({ ok: true, order: result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ ok: false, error: msg });
    }
  });

  app.get('/api/orders/admin', requireAdminAuth, (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100')
      .all() as Array<Record<string, unknown>>;
    const mapped = rows.map((row) => {
      const items = db
        .prepare('SELECT * FROM order_items WHERE order_id = ?')
        .all(String(row.id)) as Array<Record<string, unknown>>;
      let customer = {};
      try {
        customer = JSON.parse(String(row.customer_snapshot_json || '{}'));
      } catch {
        customer = {};
      }
      return {
        id: String(row.id),
        reference: String(row.reference),
        createdAt: String(row.created_at),
        status: String(row.status),
        paymentStatus: String(row.payment_status),
        customer,
        paymentMethod: String(row.payment_method),
        notes: String(row.notes || ''),
        currencyCode: String(row.currency_code || 'USD'),
        subtotalUsd: Number(row.subtotal_usd || 0),
        discountCode: row.discount_code ? String(row.discount_code) : null,
        discountAmountUsd: Number(row.discount_amount_usd || 0),
        totalUsd: Number(row.total_usd || 0),
        formattedTotal: String(row.formatted_total || ''),
        items: items.map((it) => ({
          slug: String(it.slug),
          name: String(it.product_name),
          size: String(it.size),
          qty: Number(it.qty),
          colour: String(it.colour),
          colourCode: String(it.colour_code),
          unitPriceUsd: Number(it.unit_price_usd),
          lineTotalUsd: Number(it.line_total_usd),
        })),
      };
    });
    res.json({ ok: true, orders: mapped });
  });

  // Ensure unknown /api/* routes & errors return JSON instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      console.error('[Maison Shamima API Error]', err instanceof Error ? err.message : err);
      res.status(500).json({
        ok: false,
        code: 'SERVER_ERROR',
        error: 'An unexpected error occurred. Please try again.',
      });
      return;
    }
    next(err);
  });

  // Serve frontend (Vite middleware in development, static dist in production)
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison Shamima server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Maison Shamima server:', err);
  process.exit(1);
});
