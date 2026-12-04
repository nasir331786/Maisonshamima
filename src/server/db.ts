import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ABAYA_SIZES,
  PRODUCTS as STATIC_PRODUCTS,
  SIGNATURE_SLUGS,
  type CollectionSlug,
  type CurrencyCode,
  type FabricSwatchOption,
  type Product,
  type ProductStatus,
} from '../data/catalog.ts';
import {
  DEFAULT_WEBSITE_CONTENT,
  type WebsiteContentConfig,
} from '../data/siteContent.ts';

export type AdminRole = 'super_admin' | 'manager' | 'staff';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_invoice'
  | 'paid'
  | 'refunded'
  | 'failed';

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.resolve(DATA_DIR, 'maison-shamima.db');
const LEGACY_ORDERS_PATH = path.resolve(DATA_DIR, 'orders-store.json');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid database destination path.');
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  createSchema(db);
  seedInitialData(db);
  migrateLegacyProductMediaUrls(db);
  dbInstance = db;
  return db;
}

export function runInTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn(db);
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // Ignore rollback failures
    }
    throw err;
  }
}

export function hashPasswordWithSalt(password: string, salt?: string): {
  salt: string;
  hashHex: string;
} {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hashHex };
}

export function verifyPasswordHash(
  password: string,
  salt: string,
  expectedHashHex: string
): boolean {
  try {
    const computed = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (computed.length !== expected.length) return false;
    return crypto.timingSafeEqual(computed, expected);
  } catch {
    return false;
  }
}

function createSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('super_admin', 'manager', 'staff')),
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      reset_token_hash TEXT,
      reset_token_expires TEXT,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('handbeaded', 'crystal-lace', 'collar-coat', 'bridal')),
      price_usd REAL NOT NULL,
      sale_price_usd REAL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      colour TEXT NOT NULL,
      fabric TEXT NOT NULL,
      highlight TEXT NOT NULL,
      embroidery_details TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      fabric_swatches_json TEXT NOT NULL,
      customisation_json TEXT NOT NULL,
      shipping TEXT NOT NULL,
      returns TEXT NOT NULL,
      availability TEXT NOT NULL,
      lead_time_note TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft', 'out_of_stock', 'archived')),
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_exclusive INTEGER NOT NULL DEFAULT 0,
      badges_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      image_alt TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_media (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video', 'poster')),
      url TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      sku TEXT NOT NULL UNIQUE,
      size_code TEXT NOT NULL,
      colour_name TEXT NOT NULL,
      colour_hex TEXT NOT NULL,
      price_override_usd REAL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id TEXT REFERENCES product_variants(id) ON DELETE CASCADE,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 3,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
      delta_qty INTEGER NOT NULL,
      balance_after INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      actor_email TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled')),
      payment_status TEXT NOT NULL DEFAULT 'awaiting_invoice' CHECK (payment_status IN ('pending', 'awaiting_invoice', 'paid', 'refunded', 'failed')),
      payment_method TEXT NOT NULL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      discount_code TEXT,
      discount_amount_usd REAL NOT NULL DEFAULT 0,
      subtotal_usd REAL NOT NULL,
      total_usd REAL NOT NULL,
      formatted_total TEXT NOT NULL,
      customer_snapshot_json TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      slug TEXT NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL,
      qty INTEGER NOT NULL,
      colour TEXT NOT NULL,
      colour_code TEXT NOT NULL,
      unit_price_usd REAL NOT NULL,
      line_total_usd REAL NOT NULL,
      customisation_note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'awaiting_invoice',
      amount_usd REAL NOT NULL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      transaction_ref TEXT NOT NULL DEFAULT '',
      paid_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipping_tracking (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
      courier_name TEXT NOT NULL DEFAULT '',
      tracking_number TEXT NOT NULL DEFAULT '',
      delivery_status TEXT NOT NULL DEFAULT 'pending',
      estimated_dispatch TEXT NOT NULL DEFAULT '',
      shipped_at TEXT,
      delivered_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS discounts (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
      value REAL NOT NULL,
      min_order_usd REAL NOT NULL DEFAULT 0,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      starts_at TEXT,
      expires_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS site_content (
      key TEXT PRIMARY KEY,
      section TEXT NOT NULL,
      content_json TEXT NOT NULL,
      updated_by TEXT NOT NULL DEFAULT 'system',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_enquiries (
      id TEXT PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      kind TEXT NOT NULL CHECK (kind IN ('bespoke', 'contact', 'order', 'wholesale', 'chat')),
      status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_review', 'responded', 'closed')),
      client_name TEXT NOT NULL DEFAULT '',
      client_email TEXT NOT NULL DEFAULT '',
      client_phone TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      garment TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '{}',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_activity_logs (
      id TEXT PRIMARY KEY,
      admin_user_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      region_code TEXT NOT NULL DEFAULT 'AE',
      lang TEXT NOT NULL DEFAULT 'en',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_product_media_pid ON product_media(product_id);
    CREATE INDEX IF NOT EXISTS idx_inventory_pid ON inventory(product_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_enquiries_created ON customer_enquiries(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_activity_created ON admin_activity_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_newsletter_created ON newsletter_subscribers(created_at DESC);
  `);
}

function migrateLegacyProductMediaUrls(db: DatabaseSync): void {
  const urlMap: Array<[string, string]> = [
    ['al-kimbafarasher-walimahnikkah-bridal-abaya-set', '/assets/products/al-kimba-bridal-abaya-set.png'],
    ['dhahab-gold-abaya-set', '/assets/products/dhahab-gold-abaya-set.png'],
    ['green-plisse-balloon-sleeve-abaya', '/assets/products/olive-aura-plisse-abaya.png'],
    ['haya-luxury-handbeaded-abaya-set', '/assets/products/haya-luxury-handbeaded-abaya-set.jpg'],
    ['hind-lace-abaya-set', '/assets/products/hind-lace-abaya-set.png'],
    ['huda-three-piece-luxury-abaya-set', '/assets/products/huda-three-piece-luxury-abaya-set.png'],
    ['inner-slip-dress-short-hand-with-nada-abaya-fabric', '/assets/products/atelier-under-abaya-inner.png'],
    ['laylat-luxury-open-abaya-set', '/assets/products/laylat-luxury-open-abaya-set.png'],
    ['loujain-collar-abaya-set', '/assets/products/loujain-collar-abaya-set.png'],
    ['mahra-luxury-abaya-set', '/assets/products/mahra-luxury-abaya-set.jpg'],
    ['malika-abaya-set', '/assets/products/malika-abaya-set.png'],
    ['nana-lace-abaya-set', '/assets/products/nana-lace-abaya-set.png'],
    ['qamar-in-blue-crystal-set', '/assets/products/qamar-blue-crystal-abaya-set.png'],
    ['qamar-in-sage-green-set', '/assets/products/qamar-sage-green-abaya-set.png'],
    ['qamar-peach-coral-luxury-abaya-set', '/assets/products/qamar-peach-coral-abaya-set.png'],
    ['queen-mother-luxury-lace-abaya-set-farasher-style-cut', '/assets/products/queen-mother-bridal-abaya-set.png'],
    ['queen-mother-lace-abaya-set', '/assets/products/queen-mother-lace-abaya-set.jpg'],
    ['rahma-pleated-luxury-abaya-set', '/assets/products/rahma-pleated-luxury-abaya-set.png'],
    ['saa-gold-lace-luxury-abaya-set', '/assets/products/saa-gold-lace-luxury-abaya-set.png'],
    ['shams-abaya-set', '/assets/products/shams-abaya-set.jpg'],
    ['thana-abaya-100-pure-silk-abaya', '/assets/products/thana-pure-silk-swarovski-abaya.png'],
    ['yalwa-luxury-lace-abaya-set', '/assets/products/yalwa-luxury-lace-abaya-set.jpg'],
    ['banner-hero-collection.jpg', '/assets/products/queen-mother-lace-abaya-set.jpg'],
    ['-gown.jpg', '-abaya.jpg'],
  ];

  const updateMedia = db.prepare('UPDATE product_media SET url = ? WHERE id = ?');
  const legacyRows = db
    .prepare(
      "SELECT id, url FROM product_media WHERE url LIKE '%maisonashshifa.com%' OR url LIKE '%-gown.jpg' OR url LIKE '%banner-hero-collection.jpg%'"
    )
    .all() as Array<{ id: string; url: string }>;

  if (legacyRows.length > 0) {
    db.exec('BEGIN IMMEDIATE;');
    try {
      for (const row of legacyRows) {
        let nextUrl = row.url;
        if (nextUrl.endsWith('-gown.jpg')) {
          nextUrl = nextUrl.replace(/-gown\.jpg$/i, '-abaya.jpg');
        } else {
          for (const [needle, localPath] of urlMap) {
            if (nextUrl.includes(needle)) {
              nextUrl = localPath;
              break;
            }
          }
        }
        if (nextUrl !== row.url) {
          updateMedia.run(nextUrl, row.id);
        }
      }
      db.exec('COMMIT;');
    } catch {
      try {
        db.exec('ROLLBACK;');
      } catch {
        // Ignore
      }
    }
  }
}

function buildProductSku(slug: string, idx: number): string {
  const prefix = slug
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6);
  return `MSH-${prefix || 'ABY'}-${String(idx + 1).padStart(3, '0')}`;
}

function seedInitialData(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // 1. Seed products from genuine catalog if empty
  const prodCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM products').get() as { cnt: number };
  if (Number(prodCountRow?.cnt || 0) === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        id, slug, sku, name, description, category, price_usd, sale_price_usd, currency_code,
        colour, fabric, highlight, embroidery_details, details_json, sizes_json,
        fabric_swatches_json, customisation_json, shipping, returns, availability,
        lead_time_note, status, is_featured, is_exclusive, badges_json, seo_title,
        seo_description, image_alt, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertMedia = db.prepare(`
      INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertVariant = db.prepare(`
      INSERT INTO product_variants (id, product_id, sku, size_code, colour_name, colour_hex, price_override_usd, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertInv = db.prepare(`
      INSERT INTO inventory (id, product_id, variant_id, stock_qty, low_stock_threshold, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const signatureSet = new Set(SIGNATURE_SLUGS);
    const defaultSizes = ABAYA_SIZES.map((s) => s.code);

    db.exec('BEGIN IMMEDIATE;');
    try {
      STATIC_PRODUCTS.forEach((p, idx) => {
        const productId = `prod-${p.slug}`;
        const sku = buildProductSku(p.slug, idx);
        const initialStock = p.availability === 'Ready for Atelier Dispatch' ? 10 : 6;
        const isFeatured = signatureSet.has(p.slug) ? 1 : 0;
        const isExclusive = p.badges.includes('Bestseller') && p.price >= 550 ? 1 : 0;
        const badges = isExclusive
          ? ([...p.badges, 'Exclusive'] as ('New' | 'Bestseller' | 'Exclusive')[])
          : p.badges;

        insertProduct.run(
          productId,
          p.slug,
          sku,
          p.name,
          p.description,
          p.category,
          p.price,
          null,
          'USD',
          p.colour,
          p.fabric,
          p.highlight,
          p.highlight,
          JSON.stringify(p.details),
          JSON.stringify(defaultSizes),
          JSON.stringify(p.fabricSwatches),
          JSON.stringify(p.customisation),
          p.shipping,
          p.returns,
          p.availability,
          p.leadTimeNote,
          'active',
          isFeatured,
          isExclusive,
          JSON.stringify(badges),
          `${p.name} — Maison Shamima`,
          p.description.slice(0, 160),
          `${p.name} — Maison Shamima luxury abaya`,
          idx + 1,
          now,
          now
        );

        p.images.forEach((imgUrl, mIdx) => {
          insertMedia.run(
            `med-${productId}-img-${mIdx}`,
            productId,
            'image',
            imgUrl,
            `${p.name} — view ${mIdx + 1}`,
            mIdx,
            now
          );
        });
        if (p.videoUrl) {
          insertMedia.run(
            `med-${productId}-vid-0`,
            productId,
            'video',
            p.videoUrl,
            `${p.name} couture film`,
            p.images.length,
            now
          );
        }
        if (p.videoPoster) {
          insertMedia.run(
            `med-${productId}-pos-0`,
            productId,
            'poster',
            p.videoPoster,
            `${p.name} film poster`,
            p.images.length + 1,
            now
          );
        }

        // Primary inventory record per product
        insertInv.run(`inv-${productId}`, productId, null, initialStock, 3, now);

        // Variant inventory rows for default sizes + signature colour
        const primaryHex = p.fabricSwatches[0]?.hex || '#14120F';
        defaultSizes.forEach((sz, sIdx) => {
          const shortSize = sz.split('/')[0].trim();
          const varId = `var-${productId}-${shortSize.toLowerCase()}`;
          insertVariant.run(
            varId,
            productId,
            `${sku}-${shortSize}`,
            sz,
            p.colour,
            primaryHex,
            null,
            now
          );
          insertInv.run(
            `inv-${varId}`,
            productId,
            varId,
            Math.max(1, Math.floor(initialStock / defaultSizes.length) + (sIdx === 2 ? 1 : 0)),
            2,
            now
          );
        });
      });
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  }

  // 2. Seed site_content if empty
  const contentCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM site_content').get() as {
    cnt: number;
  };
  if (Number(contentCountRow?.cnt || 0) === 0) {
    db.prepare(
      'INSERT INTO site_content (key, section, content_json, updated_by, updated_at) VALUES (?, ?, ?, ?, ?)'
    ).run(
      'storefront',
      'global',
      JSON.stringify(DEFAULT_WEBSITE_CONTENT),
      'system',
      now
    );
  }

  // 3. Migrate real persisted legacy orders from .data/orders-store.json if present & DB orders empty
  const orderCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM orders').get() as { cnt: number };
  if (Number(orderCountRow?.cnt || 0) === 0 && fs.existsSync(LEGACY_ORDERS_PATH)) {
    try {
      const raw = fs.readFileSync(LEGACY_ORDERS_PATH, 'utf8');
      const legacyOrders = JSON.parse(raw) as Array<{
        id: string;
        reference: string;
        createdAt: string;
        status: string;
        customer: {
          fullName: string;
          email: string;
          phone: string;
          country: string;
          city: string;
          postalCode?: string;
          address: string;
        };
        paymentMethod: string;
        notes?: string;
        currencyCode: string;
        subtotalUsd: number;
        formattedTotal: string;
        items: Array<{
          slug: string;
          name: string;
          size: string;
          qty: number;
          colour: string;
          colourCode: string;
          unitPriceUsd: number;
          lineTotalUsd: number;
          customisationNote?: string;
        }>;
      }>;
      if (Array.isArray(legacyOrders) && legacyOrders.length > 0) {
        for (const o of legacyOrders) {
          const custEmail = String(o.customer?.email || '').trim().toLowerCase();
          if (!custEmail) continue;
          let cust = db
            .prepare('SELECT id FROM customers WHERE email = ?')
            .get(custEmail) as { id: string } | undefined;
          if (!cust) {
            const custId = `cust-${crypto.randomBytes(6).toString('hex')}`;
            db.prepare(
              `INSERT INTO customers (id, email, full_name, phone, country, city, postal_code, address, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
              custId,
              custEmail,
              String(o.customer.fullName || 'Client'),
              String(o.customer.phone || ''),
              String(o.customer.country || ''),
              String(o.customer.city || ''),
              String(o.customer.postalCode || ''),
              String(o.customer.address || ''),
              o.createdAt || now,
              o.createdAt || now
            );
            cust = { id: custId };
          }
          const validStatus: OrderStatus =
            o.status === 'processing' || o.status === 'confirmed' ? o.status : 'confirmed';
          db.prepare(
            `INSERT INTO orders (
              id, reference, customer_id, status, payment_status, payment_method, currency_code,
              discount_code, discount_amount_usd, subtotal_usd, total_usd, formatted_total,
              customer_snapshot_json, notes, internal_notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            o.id,
            o.reference,
            cust.id,
            validStatus,
            'awaiting_invoice',
            o.paymentMethod || 'Private Concierge Invoice & Encrypted Card Link',
            o.currencyCode || 'USD',
            null,
            0,
            Number(o.subtotalUsd || 0),
            Number(o.subtotalUsd || 0),
            o.formattedTotal || `$${o.subtotalUsd || 0}`,
            JSON.stringify(o.customer),
            o.notes || '',
            '',
            o.createdAt || now,
            o.createdAt || now
          );
          for (const it of o.items || []) {
            const pRow = db
              .prepare('SELECT id, sku FROM products WHERE slug = ?')
              .get(it.slug) as { id: string; sku: string } | undefined;
            db.prepare(
              `INSERT INTO order_items (id, order_id, product_id, slug, product_name, sku, size, qty, colour, colour_code, unit_price_usd, line_total_usd, customisation_note)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
              `oi-${crypto.randomBytes(6).toString('hex')}`,
              o.id,
              pRow?.id || null,
              it.slug,
              it.name,
              pRow?.sku || '',
              it.size,
              Number(it.qty || 1),
              it.colour || 'Signature',
              it.colourCode || '#E8DCC8',
              Number(it.unitPriceUsd || 0),
              Number(it.lineTotalUsd || 0),
              it.customisationNote || ''
            );
          }
          db.prepare(
            `INSERT INTO payments (id, order_id, method, status, amount_usd, currency_code, transaction_ref, paid_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            `pay-${crypto.randomBytes(6).toString('hex')}`,
            o.id,
            o.paymentMethod || 'Private Concierge Invoice',
            'awaiting_invoice',
            Number(o.subtotalUsd || 0),
            o.currencyCode || 'USD',
            '',
            null,
            o.createdAt || now,
            o.createdAt || now
          );
          db.prepare(
            `INSERT INTO shipping_tracking (id, order_id, courier_name, tracking_number, delivery_status, estimated_dispatch, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(
            `shp-${crypto.randomBytes(6).toString('hex')}`,
            o.id,
            '',
            '',
            validStatus,
            '',
            o.createdAt || now
          );
        }
      }
    } catch {
      // Ignore legacy migration parsing issues
    }
  }
}

export function hydrateProductFromRow(
  db: DatabaseSync,
  row: Record<string, unknown>
): Product {
  const id = String(row.id || '');
  const mediaRows = db
    .prepare(
      'SELECT media_type, url, alt_text FROM product_media WHERE product_id = ? ORDER BY sort_order ASC'
    )
    .all(id) as Array<{ media_type: string; url: string; alt_text: string }>;

  const images = mediaRows.filter((m) => m.media_type === 'image').map((m) => m.url);
  const videoUrl = mediaRows.find((m) => m.media_type === 'video')?.url;
  const videoPoster = mediaRows.find((m) => m.media_type === 'poster')?.url;

  const invRow = db
    .prepare(
      'SELECT stock_qty, low_stock_threshold FROM inventory WHERE product_id = ? AND variant_id IS NULL LIMIT 1'
    )
    .get(id) as { stock_qty: number; low_stock_threshold: number } | undefined;

  const regularPrice = Number(row.price_usd || 0);
  const saleRaw = row.sale_price_usd !== null && row.sale_price_usd !== undefined ? Number(row.sale_price_usd) : null;
  const effectivePrice = saleRaw !== null && saleRaw > 0 && saleRaw < regularPrice ? saleRaw : regularPrice;

  const safeParse = <T>(raw: unknown, fallback: T): T => {
    try {
      return JSON.parse(String(raw ?? '')) as T;
    } catch {
      return fallback;
    }
  };

  return {
    id,
    slug: String(row.slug || ''),
    sku: String(row.sku || ''),
    name: String(row.name || ''),
    price: effectivePrice,
    regularPrice,
    salePrice: saleRaw,
    currencyCode: (String(row.currency_code || 'USD') as CurrencyCode) || 'USD',
    description: String(row.description || ''),
    colour: String(row.colour || ''),
    highlight: String(row.highlight || ''),
    shipping: String(row.shipping || ''),
    returns: String(row.returns || ''),
    fabric: String(row.fabric || ''),
    embroideryDetails: String(row.embroidery_details || ''),
    details: safeParse<string[]>(row.details_json, []),
    category: String(row.category || 'handbeaded') as CollectionSlug,
    badges: safeParse<('New' | 'Bestseller' | 'Exclusive')[]>(row.badges_json, []),
    sizes: safeParse<string[]>(row.sizes_json, ABAYA_SIZES.map((s) => s.code)),
    images: images.length > 0 ? images : ['/assets/products/queen-mother-lace-abaya-set.jpg'],
    ...(videoUrl ? { videoUrl } : {}),
    ...(videoPoster ? { videoPoster } : {}),
    availability:
      row.availability === 'Ready for Atelier Dispatch'
        ? 'Ready for Atelier Dispatch'
        : 'Made to Order',
    leadTimeNote: String(row.lead_time_note || ''),
    stockQty: Number(invRow?.stock_qty ?? 0),
    lowStockThreshold: Number(invRow?.low_stock_threshold ?? 3),
    status: String(row.status || 'active') as ProductStatus,
    isFeatured: Boolean(Number(row.is_featured || 0)),
    isExclusive: Boolean(Number(row.is_exclusive || 0)),
    seoTitle: String(row.seo_title || ''),
    seoDescription: String(row.seo_description || ''),
    imageAlt: String(row.image_alt || ''),
    fabricSwatches: safeParse<FabricSwatchOption[]>(row.fabric_swatches_json, []),
    customisation: safeParse(row.customisation_json, {
      supportsCustomColour: true,
      embellishmentOptions: ['Signature Hand-Beading'],
      sleeveOptions: ['Standard Atelier Cut'],
      lengthOptions: ['Standard Couture Length (52–60)'],
    }),
  };
}

export function listStorefrontProducts(): Product[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM products
       WHERE status IN ('active', 'out_of_stock')
       ORDER BY is_featured DESC, sort_order ASC, created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => hydrateProductFromRow(db, r));
}

export function listAllAdminProducts(): Product[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM products ORDER BY sort_order ASC, created_at DESC')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => hydrateProductFromRow(db, r));
}

export function getDbProductBySlug(slug: string): Product | undefined {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM products WHERE slug = ? LIMIT 1')
    .get(slug) as Record<string, unknown> | undefined;
  return row ? hydrateProductFromRow(db, row) : undefined;
}

export function getWebsiteContent(): WebsiteContentConfig {
  const db = getDb();
  const row = db
    .prepare("SELECT content_json FROM site_content WHERE key = 'storefront' LIMIT 1")
    .get() as { content_json?: string } | undefined;
  if (!row?.content_json) return DEFAULT_WEBSITE_CONTENT;
  try {
    const parsed = JSON.parse(row.content_json) as Partial<WebsiteContentConfig>;
    return {
      ...DEFAULT_WEBSITE_CONTENT,
      ...parsed,
      announcementBar: { ...DEFAULT_WEBSITE_CONTENT.announcementBar, ...(parsed.announcementBar || {}) },
      hero: { ...DEFAULT_WEBSITE_CONTENT.hero, ...(parsed.hero || {}) },
      promotionalBanner: {
        ...DEFAULT_WEBSITE_CONTENT.promotionalBanner,
        ...(parsed.promotionalBanner || {}),
      },
      featuredCollection: {
        ...DEFAULT_WEBSITE_CONTENT.featuredCollection,
        ...(parsed.featuredCollection || {}),
      },
      storyContent: { ...DEFAULT_WEBSITE_CONTENT.storyContent, ...(parsed.storyContent || {}) },
      contactDetails: { ...DEFAULT_WEBSITE_CONTENT.contactDetails, ...(parsed.contactDetails || {}) },
      footerContent: { ...DEFAULT_WEBSITE_CONTENT.footerContent, ...(parsed.footerContent || {}) },
    };
  } catch {
    return DEFAULT_WEBSITE_CONTENT;
  }
}

export function logAdminActivity(params: {
  adminUserId?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO admin_activity_logs (id, admin_user_id, actor_email, actor_role, action, entity_type, entity_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    `act-${crypto.randomBytes(6).toString('hex')}`,
    params.adminUserId ?? null,
    params.actorEmail.slice(0, 254),
    params.actorRole.slice(0, 32),
    params.action.slice(0, 64),
    params.entityType.slice(0, 64),
    (params.entityId || '').slice(0, 128),
    params.summary.slice(0, 500),
    new Date().toISOString()
  );
}
