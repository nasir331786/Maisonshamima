import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import {
  ABAYA_SIZES,
  COLLECTIONS,
  type CollectionSlug,
  type CurrencyCode,
  type ProductStatus,
} from '../data/catalog.ts';
import {
  DEFAULT_WEBSITE_CONTENT,
  type WebsiteContentConfig,
} from '../data/siteContent.ts';
import {
  getDb,
  getDbProductBySlug,
  getWebsiteContent,
  hashPasswordWithSalt,
  hydrateProductFromRow,
  listAllAdminProducts,
  listStorefrontProducts,
  logAdminActivity,
  runInTransaction,
  verifyPasswordHash,
  type AdminRole,
  type OrderStatus,
  type PaymentStatus,
} from './db.ts';

export interface AdminSessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: AdminRole;
  iat: number;
  exp: number;
}

export interface AuthedRequest extends Request {
  adminUser?: AdminSessionPayload;
}

export interface AdminRoutesDeps {
  sessionSecret: string;
  checkRateLimit: (bucket: string, ip: string, maxRequests: number, windowMs: number) => boolean;
  getClientIp: (req: Request) => string;
  detectUploadedMedia: (
    buf: Buffer,
    kind: 'video' | 'image'
  ) => { ext: string; mimeType: string } | null;
  localUploadsDir: string;
}

const VALID_ROLES = new Set<AdminRole>(['super_admin', 'manager', 'staff']);
const VALID_CATEGORIES = new Set<CollectionSlug>(COLLECTIONS.map((c) => c.slug));
const VALID_STATUSES = new Set<ProductStatus>(['active', 'draft', 'out_of_stock', 'archived']);
const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
]);
const VALID_PAYMENT_STATUSES = new Set<PaymentStatus>([
  'pending',
  'awaiting_invoice',
  'paid',
  'refunded',
  'failed',
]);
const VALID_ENQUIRY_STATUSES = new Set(['received', 'in_review', 'responded', 'closed']);
const VALID_ENQUIRY_KINDS = new Set(['bespoke', 'contact', 'order', 'wholesale', 'chat']);
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function issueAdminJwt(
  payload: Omit<AdminSessionPayload, 'iat' | 'exp'>,
  sessionSecret: string
): string {
  const fullPayload: AdminSessionPayload = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminJwt(
  token: string,
  sessionSecret: string
): AdminSessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expected = crypto
      .createHmac('sha256', sessionSecret)
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    if (!parsed.sub || !parsed.email || !VALID_ROLES.has(parsed.role)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function escapeCsvCell(val: unknown): string {
  const raw = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function sanitizeSafeMediaUrl(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (val.startsWith('/assets/')) return val;
  try {
    const u = new URL(val);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    // Reject non-URL / javascript: / data: values
  }
  return '';
}

function slugifyProduct(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function registerStoreAndAdminRoutes(app: Express, deps: AdminRoutesDeps): void {
  const { sessionSecret, checkRateLimit, getClientIp, detectUploadedMedia, localUploadsDir } = deps;

  const authenticate = (req: AuthedRequest): AdminSessionPayload | null => {
    const auth = req.header('authorization') ?? '';
    const m = /^Bearer\s+(.+)$/i.exec(auth);
    if (!m) return null;
    const payload = verifyAdminJwt(m[1], sessionSecret);
    if (!payload) return null;
    // Verify user is still active in DB
    const db = getDb();
    const row = db
      .prepare('SELECT id, role, is_active FROM admin_users WHERE id = ? LIMIT 1')
      .get(payload.sub) as { id: string; role: AdminRole; is_active: number } | undefined;
    if (!row || Number(row.is_active) !== 1) return null;
    return { ...payload, role: row.role };
  };

  const requireRole =
    (allowed: AdminRole[]) => (req: AuthedRequest, res: Response, next: NextFunction) => {
      const user = authenticate(req);
      if (!user) {
        res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
        return;
      }
      if (!allowed.includes(user.role)) {
        res.status(403).json({
          ok: false,
          error: 'You do not have permission to perform this action.',
        });
        return;
      }
      req.adminUser = user;
      next();
    };

  // =========================================================================
  // 1. PUBLIC STOREFRONT DATA ENDPOINTS (Live Catalog, Content, Discounts, Enquiries)
  // =========================================================================
  app.get('/api/storefront/catalog', (_req, res) => {
    const products = listStorefrontProducts();
    res.json({ ok: true, products });
  });

  app.get('/api/storefront/content', (_req, res) => {
    const content = getWebsiteContent();
    res.json({ ok: true, content });
  });

  app.post('/api/storefront/discounts/validate', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('discount-check', ip, 30, 5 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many code checks. Please pause briefly.' });
      return;
    }
    const body = (req.body || {}) as { code?: unknown; subtotalUsd?: unknown };
    const code = String(body.code ?? '').trim().toUpperCase();
    const subtotalUsd = Math.max(0, Number(body.subtotalUsd ?? 0) || 0);
    if (!code) {
      res.status(400).json({ ok: false, error: 'Please enter a privilege code.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM discounts WHERE code = ? LIMIT 1')
      .get(code) as Record<string, unknown> | undefined;

    if (!row || Number(row.is_active) !== 1) {
      res.status(404).json({ ok: false, error: 'Discount code not recognized or inactive.' });
      return;
    }
    const nowIso = new Date().toISOString();
    if (row.starts_at && String(row.starts_at) > nowIso) {
      res.status(400).json({ ok: false, error: 'This privilege code is not active yet.' });
      return;
    }
    if (row.expires_at && String(row.expires_at) < nowIso) {
      res.status(400).json({ ok: false, error: 'This privilege code has expired.' });
      return;
    }
    const usageLimit = row.usage_limit !== null && row.usage_limit !== undefined ? Number(row.usage_limit) : null;
    if (usageLimit !== null && Number(row.used_count || 0) >= usageLimit) {
      res.status(400).json({ ok: false, error: 'This privilege code has reached its redemption limit.' });
      return;
    }
    const minOrder = Number(row.min_order_usd || 0);
    if (subtotalUsd < minOrder) {
      res.status(400).json({
        ok: false,
        error: `Minimum order value of $${minOrder} USD is required for ${code}.`,
      });
      return;
    }

    const type = String(row.discount_type) as 'percentage' | 'fixed';
    const val = Number(row.value || 0);
    const discountAmountUsd =
      type === 'percentage'
        ? Math.min(subtotalUsd, Math.round((subtotalUsd * val) / 100))
        : Math.min(subtotalUsd, val);

    res.json({
      ok: true,
      discount: {
        code: String(row.code),
        title: String(row.title),
        discountType: type,
        value: val,
        discountAmountUsd,
      },
    });
  });

  app.post('/api/enquiries', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('enquiries', ip, 25, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many enquiries submitted. Please wait shortly.' });
      return;
    }
    const body = (req.body || {}) as {
      reference?: unknown;
      kind?: unknown;
      name?: unknown;
      email?: unknown;
      phone?: unknown;
      country?: unknown;
      garment?: unknown;
      subject?: unknown;
      message?: unknown;
      details?: Record<string, unknown>;
    };
    const kind = VALID_ENQUIRY_KINDS.has(String(body.kind || 'contact'))
      ? String(body.kind)
      : 'contact';
    const details = body.details && typeof body.details === 'object' ? body.details : {};
    const name = String(details.name || details.fullName || body.name || '').trim().slice(0, 150);
    const email = String(details.email || body.email || '').trim().slice(0, 254).toLowerCase();
    const phone = String(details.phone || body.phone || '').trim().slice(0, 64);
    const country = String(details.country || details.region || body.country || '').trim().slice(0, 120);
    const garment = String(details.garment || body.garment || '').trim().slice(0, 200);
    const subject = String(details.subject || details.occasion || body.subject || '').trim().slice(0, 200);
    const message = String(details.message || body.message || '').trim().slice(0, 2000);
    const reference =
      String(body.reference || '')
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '')
        .slice(0, 40) || `SHM-${Date.now().toString().slice(-6)}`;

    const cleanDetails: Record<string, string> = {};
    for (const [k, v] of Object.entries(details).slice(0, 16)) {
      cleanDetails[String(k).slice(0, 40)] = String(v ?? '').trim().slice(0, 500);
    }

    const db = getDb();
    const now = new Date().toISOString();

    let customerId: string | null = null;
    if (email && EMAIL_REGEX.test(email)) {
      const existingCust = db
        .prepare('SELECT id FROM customers WHERE lower(email) = lower(?) LIMIT 1')
        .get(email) as { id: string } | undefined;
      if (existingCust) {
        customerId = existingCust.id;
      } else {
        customerId = `cust-${crypto.randomBytes(6).toString('hex')}`;
        db.prepare(
          `INSERT INTO customers (id, email, full_name, phone, country, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).run(customerId, email, name || 'Boutique Client', phone, country, now, now);
      }
    }

    const id = `enq-${crypto.randomBytes(6).toString('hex')}`;
    db.prepare(
      `INSERT INTO customer_enquiries (
        id, reference, customer_id, kind, status, client_name, client_email, client_phone,
        country, garment, subject, message, details_json, internal_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'received', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)`
    ).run(
      id,
      reference,
      customerId,
      kind,
      name,
      email,
      phone,
      country,
      garment,
      subject,
      message,
      JSON.stringify(cleanDetails),
      now,
      now
    );

    res.status(201).json({ ok: true, id, reference });
  });

  // =========================================================================
  // 2. ADMIN AUTHENTICATION, SETUP & PASSWORD RESET
  // =========================================================================
  app.get('/api/admin/auth/status', (req: AuthedRequest, res) => {
    const db = getDb();
    const row = db.prepare('SELECT COUNT(*) AS cnt FROM admin_users').get() as { cnt: number };
    const setupRequired = Number(row?.cnt || 0) === 0;
    const user = authenticate(req);
    const hasRecoveryPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());

    res.json({
      ok: true,
      setupRequired,
      authenticated: Boolean(user),
      user: user
        ? { id: user.sub, email: user.email, fullName: user.fullName, role: user.role }
        : null,
      hasRecoveryPasscode,
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('admin-auth', ip, 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many authentication attempts.' });
      return;
    }

    const body = (req.body || {}) as {
      fullName?: unknown;
      email?: unknown;
      password?: unknown;
    };
    const fullName = String(body.fullName ?? '').trim().slice(0, 120);
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    const password = String(body.password ?? '');

    if (fullName.length < 2) {
      res.status(400).json({ ok: false, error: 'Please enter the administrator full name.' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid work email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ ok: false, error: 'Password must be 8 to 128 characters.' });
      return;
    }

    const db = getDb();
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM admin_users').get() as { cnt: number };
    if (Number(countRow?.cnt || 0) > 0) {
      res.status(409).json({
        ok: false,
        error: 'Super Admin account already exists. Please sign in with email and password.',
      });
      return;
    }

    const now = new Date().toISOString();
    const id = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const { salt, hashHex } = hashPasswordWithSalt(password);

    db.prepare(
      `INSERT INTO admin_users (id, email, full_name, role, password_salt, password_hash, is_active, last_login_at, created_at, updated_at)
       VALUES (?, ?, ?, 'super_admin', ?, ?, 1, ?, ?, ?)`
    ).run(id, email, fullName, salt, hashHex, now, now, now);

    logAdminActivity({
      adminUserId: id,
      actorEmail: email,
      actorRole: 'super_admin',
      action: 'admin_setup',
      entityType: 'admin_user',
      entityId: id,
      summary: `Initialised Super Admin account (${email})`,
    });

    const token = issueAdminJwt({ sub: id, email, fullName, role: 'super_admin' }, sessionSecret);
    res.status(201).json({
      ok: true,
      token,
      user: { id, email, fullName, role: 'super_admin' },
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('admin-auth', ip, 12, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many sign-in attempts. Please wait 15 minutes before retrying.',
      });
      return;
    }

    const body = (req.body || {}) as { email?: unknown; password?: unknown };
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    const password = String(body.password ?? '');

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ ok: false, error: 'Please enter both email and password.' });
      return;
    }

    const db = getDb();
    const userRow = db
      .prepare('SELECT * FROM admin_users WHERE email = ? LIMIT 1')
      .get(email) as
      | {
          id: string;
          email: string;
          full_name: string;
          role: AdminRole;
          password_salt: string;
          password_hash: string;
          is_active: number;
        }
      | undefined;

    if (!userRow || !verifyPasswordHash(password, userRow.password_salt, userRow.password_hash)) {
      res.status(401).json({ ok: false, error: 'Invalid administrator email or password.' });
      return;
    }
    if (Number(userRow.is_active) !== 1) {
      res.status(403).json({
        ok: false,
        error: 'This administrator account has been deactivated. Contact a Super Admin.',
      });
      return;
    }

    const now = new Date().toISOString();
    db.prepare('UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(
      now,
      now,
      userRow.id
    );

    logAdminActivity({
      adminUserId: userRow.id,
      actorEmail: userRow.email,
      actorRole: userRow.role,
      action: 'admin_login',
      entityType: 'admin_user',
      entityId: userRow.id,
      summary: 'Signed in to Maison Shamima Admin Console',
    });

    const token = issueAdminJwt(
      {
        sub: userRow.id,
        email: userRow.email,
        fullName: userRow.full_name,
        role: userRow.role,
      },
      sessionSecret
    );

    res.json({
      ok: true,
      token,
      user: {
        id: userRow.id,
        email: userRow.email,
        fullName: userRow.full_name,
        role: userRow.role,
      },
    });
  });

  app.post('/api/admin/auth/forgot-password', async (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('admin-reset', ip, 6, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many reset requests. Please try again later.' });
      return;
    }

    const body = (req.body || {}) as { email?: unknown };
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid account email.' });
      return;
    }

    const db = getDb();
    const userRow = db
      .prepare('SELECT id, email, full_name, is_active FROM admin_users WHERE email = ? LIMIT 1')
      .get(email) as { id: string; email: string; full_name: string; is_active: number } | undefined;

    if (userRow && Number(userRow.is_active) === 1) {
      const rawToken = crypto.randomBytes(24).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();

      db.prepare(
        'UPDATE admin_users SET reset_token_hash = ?, reset_token_expires = ?, updated_at = ? WHERE id = ?'
      ).run(tokenHash, expiresAt, new Date().toISOString(), userRow.id);

      // Dispatch email if Resend / webhook relay configured
      const resendKey = process.env.RESEND_API_KEY?.trim();
      if (resendKey) {
        const appUrl = process.env.APP_URL || 'https://maisonshamima.com';
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.SMTP_FROM_EMAIL || 'concierge@maisonshamima.com',
            to: [userRow.email],
            subject: 'Maison Shamima Admin — Password Reset',
            text: `Hello ${userRow.full_name},\n\nUse this 20-minute password reset code: ${rawToken}\nOr visit ${appUrl}/admin\n`,
          }),
        }).catch(() => {});
      }
    }

    res.json({
      ok: true,
      message:
        'If an active administrator account matches that email, reset instructions have been issued.',
    });
  });

  app.post('/api/admin/auth/reset-password', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('admin-reset', ip, 10, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many reset attempts. Please wait before retrying.' });
      return;
    }

    const body = (req.body || {}) as {
      email?: unknown;
      resetToken?: unknown;
      recoveryPasscode?: unknown;
      newPassword?: unknown;
    };
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    const resetToken = String(body.resetToken ?? '').trim();
    const recoveryPasscode = String(body.recoveryPasscode ?? '').trim();
    const newPassword = String(body.newPassword ?? '');

    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid administrator email.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ ok: false, error: 'New password must be 8 to 128 characters.' });
      return;
    }

    const db = getDb();
    const userRow = db
      .prepare(
        'SELECT id, email, role, is_active, reset_token_hash, reset_token_expires FROM admin_users WHERE email = ? LIMIT 1'
      )
      .get(email) as
      | {
          id: string;
          email: string;
          role: AdminRole;
          is_active: number;
          reset_token_hash: string | null;
          reset_token_expires: string | null;
        }
      | undefined;

    if (!userRow || Number(userRow.is_active) !== 1) {
      res.status(400).json({ ok: false, error: 'Invalid reset verification details.' });
      return;
    }

    let authorized = false;

    // Method 1: Verify server ADMIN_PASSCODE recovery key if configured
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && recoveryPasscode) {
      const a = Buffer.from(recoveryPasscode);
      const b = Buffer.from(envPasscode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        authorized = true;
      }
    }

    // Method 2: Verify one-time hashed reset token
    if (!authorized && resetToken && userRow.reset_token_hash && userRow.reset_token_expires) {
      if (userRow.reset_token_expires > new Date().toISOString()) {
        const candidateHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        const a = Buffer.from(candidateHash);
        const b = Buffer.from(userRow.reset_token_hash);
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
          authorized = true;
        }
      }
    }

    if (!authorized) {
      res.status(401).json({
        ok: false,
        error: 'Invalid or expired reset token / recovery passcode.',
      });
      return;
    }

    const { salt, hashHex } = hashPasswordWithSalt(newPassword);
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE admin_users
       SET password_salt = ?, password_hash = ?, reset_token_hash = NULL, reset_token_expires = NULL, updated_at = ?
       WHERE id = ?`
    ).run(salt, hashHex, now, userRow.id);

    logAdminActivity({
      adminUserId: userRow.id,
      actorEmail: userRow.email,
      actorRole: userRow.role,
      action: 'password_reset',
      entityType: 'admin_user',
      entityId: userRow.id,
      summary: 'Administrator password updated via secure reset',
    });

    res.json({ ok: true, message: 'Password updated. You may now sign in.' });
  });

  app.get('/api/admin/auth/me', requireRole(['super_admin', 'manager', 'staff']), (req: AuthedRequest, res) => {
    res.json({ ok: true, user: req.adminUser });
  });

  // =========================================================================
  // 3. TEAM & RBAC + ACTIVITY LOGS (Super Admin only for edits; Manager can view activity)
  // =========================================================================
  app.get('/api/admin/users', requireRole(['super_admin']), (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        'SELECT id, email, full_name, role, is_active, last_login_at, created_at, updated_at FROM admin_users ORDER BY created_at ASC'
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      ok: true,
      users: rows.map((r) => ({
        id: String(r.id),
        email: String(r.email),
        fullName: String(r.full_name),
        role: String(r.role) as AdminRole,
        isActive: Boolean(Number(r.is_active)),
        lastLoginAt: r.last_login_at ? String(r.last_login_at) : null,
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      })),
    });
  });

  app.post('/api/admin/users', requireRole(['super_admin']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as {
      fullName?: unknown;
      email?: unknown;
      role?: unknown;
      password?: unknown;
    };
    const fullName = String(body.fullName ?? '').trim().slice(0, 120);
    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 254);
    const role = String(body.role ?? 'staff') as AdminRole;
    const password = String(body.password ?? '');

    if (fullName.length < 2 || !EMAIL_REGEX.test(email) || !VALID_ROLES.has(role)) {
      res.status(400).json({ ok: false, error: 'Please provide valid name, email, and role.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ ok: false, error: 'Password must be 8 to 128 characters.' });
      return;
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM admin_users WHERE email = ? LIMIT 1').get(email);
    if (existing) {
      res.status(409).json({ ok: false, error: 'An admin account with this email already exists.' });
      return;
    }

    const id = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const { salt, hashHex } = hashPasswordWithSalt(password);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO admin_users (id, email, full_name, role, password_salt, password_hash, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(id, email, fullName, role, salt, hashHex, now, now);

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'super_admin',
      action: 'user_create',
      entityType: 'admin_user',
      entityId: id,
      summary: `Added ${role} team member: ${email}`,
    });

    res.status(201).json({
      ok: true,
      user: { id, email, fullName, role, isActive: true, lastLoginAt: null, createdAt: now, updatedAt: now },
    });
  });

  app.patch('/api/admin/users/:id', requireRole(['super_admin']), (req: AuthedRequest, res) => {
    const targetId = String(req.params.id || '').trim();
    const body = (req.body || {}) as {
      role?: unknown;
      isActive?: unknown;
      newPassword?: unknown;
    };
    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM admin_users WHERE id = ? LIMIT 1')
      .get(targetId) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Admin user not found.' });
      return;
    }

    const nextRole = body.role && VALID_ROLES.has(String(body.role) as AdminRole)
      ? (String(body.role) as AdminRole)
      : (String(existing.role) as AdminRole);
    const nextActive = typeof body.isActive === 'boolean' ? (body.isActive ? 1 : 0) : Number(existing.is_active);

    // Prevent locking out the last active Super Admin
    if (String(existing.role) === 'super_admin' && (nextRole !== 'super_admin' || nextActive === 0)) {
      const superAdmins = db
        .prepare("SELECT COUNT(*) AS cnt FROM admin_users WHERE role = 'super_admin' AND is_active = 1 AND id != ?")
        .get(targetId) as { cnt: number };
      if (Number(superAdmins?.cnt || 0) === 0) {
        res.status(400).json({
          ok: false,
          error: 'At least one active Super Admin account must remain active.',
        });
        return;
      }
    }

    const now = new Date().toISOString();
    if (typeof body.newPassword === 'string' && body.newPassword.length > 0) {
      if (body.newPassword.length < 8) {
        res.status(400).json({ ok: false, error: 'New password must be at least 8 characters.' });
        return;
      }
      const { salt, hashHex } = hashPasswordWithSalt(body.newPassword);
      db.prepare(
        'UPDATE admin_users SET role = ?, is_active = ?, password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?'
      ).run(nextRole, nextActive, salt, hashHex, now, targetId);
    } else {
      db.prepare('UPDATE admin_users SET role = ?, is_active = ?, updated_at = ? WHERE id = ?').run(
        nextRole,
        nextActive,
        now,
        targetId
      );
    }

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'super_admin',
      action: 'user_update',
      entityType: 'admin_user',
      entityId: targetId,
      summary: `Updated ${String(existing.email)} (${nextRole}, ${nextActive ? 'active' : 'suspended'})`,
    });

    res.json({ ok: true });
  });

  app.delete('/api/admin/users/:id', requireRole(['super_admin']), (req: AuthedRequest, res) => {
    const targetId = String(req.params.id || '').trim();
    if (targetId === req.adminUser?.sub) {
      res.status(400).json({ ok: false, error: 'You cannot delete your own active account.' });
      return;
    }
    const db = getDb();
    const existing = db
      .prepare('SELECT email, role FROM admin_users WHERE id = ? LIMIT 1')
      .get(targetId) as { email: string; role: string } | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Admin user not found.' });
      return;
    }
    db.prepare('DELETE FROM admin_users WHERE id = ?').run(targetId);

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'super_admin',
      action: 'user_delete',
      entityType: 'admin_user',
      entityId: targetId,
      summary: `Removed admin user: ${existing.email}`,
    });

    res.json({ ok: true });
  });

  app.get('/api/admin/activity', requireRole(['super_admin', 'manager']), (_req, res) => {
    const db = getDb();
    const logs = db
      .prepare('SELECT * FROM admin_activity_logs ORDER BY created_at DESC LIMIT 100')
      .all();
    res.json({ ok: true, logs });
  });

  // =========================================================================
  // 4. DASHBOARD OVERVIEW & SALES SERIES
  // =========================================================================
  app.get('/api/admin/dashboard', requireRole(['super_admin', 'manager', 'staff']), (req, res) => {
    const range = String(req.query.range || 'monthly');
    const db = getDb();

    const orderAgg = db
      .prepare(`
        SELECT
          COUNT(*) AS totalOrders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_usd ELSE 0 END), 0) AS totalSalesUsd,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingOrders,
          SUM(CASE WHEN status IN ('confirmed', 'processing', 'packed') THEN 1 ELSE 0 END) AS processingOrders,
          SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shippedOrders,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS deliveredOrders,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledOrders
        FROM orders
      `)
      .get() as Record<string, unknown>;

    const customerCountRow = db.prepare('SELECT COUNT(*) AS cnt FROM customers').get() as {
      cnt: number;
    };
    const productStatsRow = db
      .prepare(`
        SELECT
          SUM(CASE WHEN p.status = 'active' THEN 1 ELSE 0 END) AS activeProducts,
          SUM(CASE WHEN p.status IN ('active', 'out_of_stock') AND COALESCE(i.stock_qty, 0) <= COALESCE(i.low_stock_threshold, 3) THEN 1 ELSE 0 END) AS lowStockProducts
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id AND i.variant_id IS NULL
      `)
      .get() as Record<string, unknown>;

    const lowStockList = db
      .prepare(`
        SELECT p.id, p.slug, p.sku, p.name, p.status, COALESCE(i.stock_qty, 0) AS stock_qty, COALESCE(i.low_stock_threshold, 3) AS low_stock_threshold
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id AND i.variant_id IS NULL
        WHERE p.status IN ('active', 'out_of_stock') AND COALESCE(i.stock_qty, 0) <= COALESCE(i.low_stock_threshold, 3)
        ORDER BY stock_qty ASC, p.name ASC
        LIMIT 8
      `)
      .all();

    const recentOrders = db
      .prepare(`
        SELECT id, reference, status, payment_status, payment_method, total_usd, formatted_total, customer_snapshot_json, created_at
        FROM orders
        ORDER BY created_at DESC
        LIMIT 8
      `)
      .all() as Array<Record<string, unknown>>;

    // Build real sales chart buckets from persisted orders
    const allOrders = db
      .prepare("SELECT total_usd, status, created_at FROM orders WHERE status != 'cancelled' ORDER BY created_at ASC")
      .all() as Array<{ total_usd: number; status: string; created_at: string }>;

    const bucketMap = new Map<string, { label: string; salesUsd: number; orders: number }>();
    const now = new Date();
    const bucketCount = range === 'daily' ? 14 : range === 'weekly' ? 8 : 6;

    for (let i = bucketCount - 1; i >= 0; i -= 1) {
      const d = new Date(now);
      let key = '';
      let label = '';
      if (range === 'daily') {
        d.setUTCDate(d.getUTCDate() - i);
        key = d.toISOString().slice(0, 10);
        label = key.slice(5);
      } else if (range === 'weekly') {
        d.setUTCDate(d.getUTCDate() - i * 7);
        const year = d.getUTCFullYear();
        const start = new Date(Date.UTC(year, 0, 1));
        const week = Math.ceil(((d.getTime() - start.getTime()) / 86400000 + start.getUTCDay() + 1) / 7);
        key = `${year}-W${String(week).padStart(2, '0')}`;
        label = `W${week}`;
      } else {
        d.setUTCMonth(d.getUTCMonth() - i);
        key = d.toISOString().slice(0, 7);
        label = key;
      }
      bucketMap.set(key, { label, salesUsd: 0, orders: 0 });
    }

    for (const ord of allOrders) {
      const dt = new Date(ord.created_at);
      if (Number.isNaN(dt.getTime())) continue;
      let key = '';
      if (range === 'daily') {
        key = dt.toISOString().slice(0, 10);
      } else if (range === 'weekly') {
        const year = dt.getUTCFullYear();
        const start = new Date(Date.UTC(year, 0, 1));
        const week = Math.ceil(((dt.getTime() - start.getTime()) / 86400000 + dt.getUTCDay() + 1) / 7);
        key = `${year}-W${String(week).padStart(2, '0')}`;
      } else {
        key = dt.toISOString().slice(0, 7);
      }
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.salesUsd += Number(ord.total_usd || 0);
        bucket.orders += 1;
      }
    }

    res.json({
      ok: true,
      overview: {
        totalSalesUsd: Number(orderAgg?.totalSalesUsd || 0),
        totalOrders: Number(orderAgg?.totalOrders || 0),
        pendingOrders: Number(orderAgg?.pendingOrders || 0),
        processingOrders: Number(orderAgg?.processingOrders || 0),
        shippedOrders: Number(orderAgg?.shippedOrders || 0),
        deliveredOrders: Number(orderAgg?.deliveredOrders || 0),
        cancelledOrders: Number(orderAgg?.cancelledOrders || 0),
        totalCustomers: Number(customerCountRow?.cnt || 0),
        activeProducts: Number(productStatsRow?.activeProducts || 0),
        lowStockProducts: Number(productStatsRow?.lowStockProducts || 0),
      },
      salesSeries: Array.from(bucketMap.values()),
      lowStockList,
      recentOrders: recentOrders.map((o) => {
        let customerName = 'Client';
        let customerEmail = '';
        try {
          const snap = JSON.parse(String(o.customer_snapshot_json || '{}'));
          customerName = snap.fullName || 'Client';
          customerEmail = snap.email || '';
        } catch {
          // Ignore
        }
        return {
          id: o.id,
          reference: o.reference,
          status: o.status,
          paymentStatus: o.payment_status,
          paymentMethod: o.payment_method,
          totalUsd: Number(o.total_usd || 0),
          formattedTotal: String(o.formatted_total || ''),
          customerName,
          customerEmail,
          createdAt: o.created_at,
        };
      }),
    });
  });

  // =========================================================================
  // 5. MEDIA UPLOAD ENDPOINT (Images + Videos for Products & CMS)
  // =========================================================================
  app.post(
    '/api/admin/media/upload',
    requireRole(['super_admin', 'manager']),
    express.raw({
      type: [
        'video/mp4',
        'video/webm',
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/octet-stream',
      ],
      limit: '30mb',
    }),
    (req: AuthedRequest, res) => {
      const kind = req.header('x-upload-kind') === 'video' ? 'video' : 'image';
      const bodyBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const maxSize = kind === 'image' ? 6 * 1024 * 1024 : 30 * 1024 * 1024;
      if (bodyBuf.byteLength === 0 || bodyBuf.byteLength > maxSize) {
        res.status(400).json({
          ok: false,
          error:
            kind === 'image'
              ? 'Image must be between 1 B and 6 MB.'
              : 'Video must be between 1 B and 30 MB.',
        });
        return;
      }
      const detected = detectUploadedMedia(bodyBuf, kind);
      if (!detected) {
        res.status(400).json({
          ok: false,
          error:
            kind === 'image'
              ? 'Unsupported image format. Please upload JPG, PNG, or WebP.'
              : 'Unsupported video format. Please upload MP4 or WebM.',
        });
        return;
      }

      const filename = `prod-${kind}-${crypto.randomBytes(8).toString('hex')}.${detected.ext}`;
      const targetPath = path.resolve(localUploadsDir, filename);
      if (!targetPath.startsWith(localUploadsDir + path.sep)) {
        res.status(400).json({ ok: false, error: 'Invalid upload destination.' });
        return;
      }
      fs.mkdirSync(localUploadsDir, { recursive: true });
      fs.writeFileSync(targetPath, bodyBuf);

      res.json({
        ok: true,
        url: `/assets/uploads/${filename}`,
        mimeType: detected.mimeType,
        bytes: bodyBuf.byteLength,
      });
    }
  );

  // =========================================================================
  // 6. PRODUCT MANAGEMENT CRUD + VARIANTS + MEDIA + INVENTORY SYNC
  // =========================================================================
  app.get('/api/admin/products', requireRole(['super_admin', 'manager', 'staff']), (_req, res) => {
    const products = listAllAdminProducts();
    res.json({ ok: true, products });
  });

  app.post('/api/admin/products', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = String(body.name ?? '').trim().slice(0, 160);
    const description = String(body.description ?? '').trim().slice(0, 2000);
    const category = String(body.category ?? 'handbeaded') as CollectionSlug;
    const rawSlug = String(body.slug ?? '').trim();
    const slug = slugifyProduct(rawSlug || name);
    const regularPrice = Number(body.regularPrice ?? body.price ?? 0);
    const salePriceRaw =
      body.salePrice !== undefined && body.salePrice !== null && body.salePrice !== ''
        ? Number(body.salePrice)
        : null;
    const skuInput = String(body.sku ?? '').trim().toUpperCase().slice(0, 64);
    const stockQty = Math.max(0, Math.round(Number(body.stockQty ?? 10) || 0));
    const lowStockThreshold = Math.max(0, Math.round(Number(body.lowStockThreshold ?? 3) || 3));

    if (name.length < 2 || !slug) {
      res.status(400).json({ ok: false, error: 'Product name is required.' });
      return;
    }
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ ok: false, error: 'Invalid Abaya collection category.' });
      return;
    }
    if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
      res.status(400).json({ ok: false, error: 'Regular price must be greater than zero.' });
      return;
    }

    const db = getDb();
    if (db.prepare('SELECT id FROM products WHERE slug = ? LIMIT 1').get(slug)) {
      res.status(409).json({ ok: false, error: `A product with slug "${slug}" already exists.` });
      return;
    }

    const sku = skuInput || `MSH-${slug.replace(/-/g, '').toUpperCase().slice(0, 6)}-${Date.now().toString().slice(-3)}`;
    if (db.prepare('SELECT id FROM products WHERE sku = ? LIMIT 1').get(sku)) {
      res.status(409).json({ ok: false, error: `SKU "${sku}" is already assigned.` });
      return;
    }

    const statusCandidate = String(body.status || 'active') as ProductStatus;
    const status: ProductStatus = VALID_STATUSES.has(statusCandidate)
      ? stockQty === 0 && statusCandidate === 'active'
        ? 'out_of_stock'
        : statusCandidate
      : 'active';

    const imagesRaw = Array.isArray(body.images) ? body.images : [];
    const images = imagesRaw
      .map((u) => sanitizeSafeMediaUrl(u))
      .filter(Boolean)
      .slice(0, 12);
    if (images.length === 0) {
      images.push('/assets/products/queen-mother-lace-abaya-set.jpg');
    }
    const videoUrl = sanitizeSafeMediaUrl(body.videoUrl);
    const videoPoster = sanitizeSafeMediaUrl(body.videoPoster);

    const sizes =
      Array.isArray(body.sizes) && body.sizes.length > 0
        ? body.sizes.map((s) => String(s).trim().slice(0, 32)).filter(Boolean)
        : ABAYA_SIZES.map((s) => s.code);

    const colour = String(body.colour ?? 'Midnight Obsidian').trim().slice(0, 80) || 'Midnight Obsidian';
    const fabricSwatches =
      Array.isArray(body.fabricSwatches) && body.fabricSwatches.length > 0
        ? body.fabricSwatches
        : [
            {
              name: colour,
              hex: '#14120F',
              family: 'Noir & Obsidian',
              matchingImageIndexes: [0],
              availability: 'photographed',
            },
          ];

    const badges = Array.isArray(body.badges)
      ? body.badges.filter((b) => b === 'New' || b === 'Bestseller' || b === 'Exclusive')
      : [];
    const isFeatured = Boolean(body.isFeatured);
    const isExclusive = Boolean(body.isExclusive) || badges.includes('Exclusive');
    if (isExclusive && !badges.includes('Exclusive')) badges.push('Exclusive');

    const id = `prod-${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    const details = Array.isArray(body.details)
      ? body.details.map((d) => String(d).trim().slice(0, 240)).filter(Boolean)
      : [
          String(body.embroideryDetails || 'Hand-finished atelier beadwork').slice(0, 240),
          'Cut in full-length luxury abaya silhouette with coordinated sheila',
        ];

    const currencyCode = (String(body.currencyCode || 'USD').toUpperCase() as CurrencyCode) || 'USD';

    runInTransaction((tx) => {
      tx.prepare(
        `INSERT INTO products (
          id, slug, sku, name, description, category, price_usd, sale_price_usd, currency_code,
          colour, fabric, highlight, embroidery_details, details_json, sizes_json,
          fabric_swatches_json, customisation_json, shipping, returns, availability,
          lead_time_note, status, is_featured, is_exclusive, badges_json, seo_title,
          seo_description, image_alt, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        slug,
        sku,
        name,
        description || `${name} — hand-finished luxury abaya by Maison Shamima.`,
        category,
        regularPrice,
        salePriceRaw !== null && salePriceRaw > 0 && salePriceRaw < regularPrice ? salePriceRaw : null,
        currencyCode,
        colour,
        String(body.fabric ?? 'Pure Korean Nida Silk & Hand Embroidery').trim().slice(0, 160),
        String(body.highlight ?? body.embroideryDetails ?? 'Hand-crafted luxury abaya').trim().slice(0, 200),
        String(body.embroideryDetails ?? '').trim().slice(0, 500),
        JSON.stringify(details),
        JSON.stringify(sizes),
        JSON.stringify(fabricSwatches),
        JSON.stringify(
          body.customisation && typeof body.customisation === 'object'
            ? body.customisation
            : {
                supportsCustomColour: true,
                embellishmentOptions: ['Signature Atelier Finish'],
                sleeveOptions: ['Standard Atelier Cut'],
                lengthOptions: ['Standard Couture Length (52–60)'],
              }
        ),
        String(body.shipping ?? 'Complimentary express international courier dispatch.').slice(0, 300),
        String(body.returns ?? 'Bespoke and made-to-order atelier assurances apply.').slice(0, 300),
        body.availability === 'Ready for Atelier Dispatch' ? 'Ready for Atelier Dispatch' : 'Made to Order',
        String(body.leadTimeNote ?? 'Dispatched within 5–10 business days with insured express courier.').slice(0, 240),
        status,
        isFeatured ? 1 : 0,
        isExclusive ? 1 : 0,
        JSON.stringify(badges),
        String(body.seoTitle || `${name} — Maison Shamima`).slice(0, 160),
        String(body.seoDescription || description.slice(0, 160)).slice(0, 240),
        String(body.imageAlt || `${name} luxury abaya`).slice(0, 160),
        0,
        now,
        now
      );

      images.forEach((imgUrl, idx) => {
        tx.prepare(
          `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
           VALUES (?, ?, 'image', ?, ?, ?, ?)`
        ).run(
          `med-${crypto.randomBytes(6).toString('hex')}`,
          id,
          imgUrl,
          String(body.imageAlt || `${name} — view ${idx + 1}`).slice(0, 160),
          idx,
          now
        );
      });

      if (videoUrl) {
        tx.prepare(
          `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
           VALUES (?, ?, 'video', ?, ?, ?, ?)`
        ).run(`med-${crypto.randomBytes(6).toString('hex')}`, id, videoUrl, `${name} video`, images.length, now);
      }
      if (videoPoster) {
        tx.prepare(
          `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
           VALUES (?, ?, 'poster', ?, ?, ?, ?)`
        ).run(`med-${crypto.randomBytes(6).toString('hex')}`, id, videoPoster, `${name} poster`, images.length + 1, now);
      }

      tx.prepare(
        `INSERT INTO inventory (id, product_id, variant_id, stock_qty, low_stock_threshold, updated_at)
         VALUES (?, ?, NULL, ?, ?, ?)`
      ).run(`inv-${id}`, id, stockQty, lowStockThreshold, now);

      tx.prepare(
        `INSERT INTO inventory_movements (id, product_id, variant_id, delta_qty, balance_after, reason, reference_id, actor_email, created_at)
         VALUES (?, ?, NULL, ?, ?, 'Initial catalog stock', ?, ?, ?)`
      ).run(
        `mov-${crypto.randomBytes(6).toString('hex')}`,
        id,
        stockQty,
        stockQty,
        sku,
        req.adminUser?.email || 'admin',
        now
      );
    });

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'product_create',
      entityType: 'product',
      entityId: id,
      summary: `Created abaya "${name}" (${sku}) at $${regularPrice}`,
    });

    const created = getDbProductBySlug(slug);
    res.status(201).json({ ok: true, product: created });
  });

  app.put('/api/admin/products/:id', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const productId = String(req.params.id || '').trim();
    const db = getDb();
    const existingRow = db
      .prepare('SELECT * FROM products WHERE id = ? LIMIT 1')
      .get(productId) as Record<string, unknown> | undefined;
    if (!existingRow) {
      res.status(404).json({ ok: false, error: 'Product not found.' });
      return;
    }
    const current = hydrateProductFromRow(db, existingRow);
    const body = (req.body || {}) as Record<string, unknown>;

    const name = String(body.name ?? current.name).trim().slice(0, 160) || current.name;
    const description = String(body.description ?? current.description).trim().slice(0, 2000);
    const category = VALID_CATEGORIES.has(String(body.category) as CollectionSlug)
      ? (String(body.category) as CollectionSlug)
      : current.category;
    const sku = String(body.sku ?? current.sku ?? '').trim().toUpperCase().slice(0, 64);
    const regularPrice = Number(body.regularPrice ?? body.price ?? current.regularPrice ?? current.price);
    const salePrice =
      body.salePrice === null || body.salePrice === ''
        ? null
        : body.salePrice !== undefined
          ? Number(body.salePrice)
          : current.salePrice ?? null;

    if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
      res.status(400).json({ ok: false, error: 'Regular price must be greater than zero.' });
      return;
    }

    const nextStockQty =
      body.stockQty !== undefined ? Math.max(0, Math.round(Number(body.stockQty))) : current.stockQty ?? 0;
    const nextThreshold =
      body.lowStockThreshold !== undefined
        ? Math.max(0, Math.round(Number(body.lowStockThreshold)))
        : current.lowStockThreshold ?? 3;

    const rawStatus = String(body.status ?? current.status ?? 'active') as ProductStatus;
    const status: ProductStatus = VALID_STATUSES.has(rawStatus)
      ? nextStockQty === 0 && rawStatus === 'active'
        ? 'out_of_stock'
        : rawStatus
      : 'active';

    const images = Array.isArray(body.images)
      ? body.images.map((u) => sanitizeSafeMediaUrl(u)).filter(Boolean).slice(0, 12)
      : current.images;
    const videoUrl =
      body.videoUrl !== undefined ? sanitizeSafeMediaUrl(body.videoUrl) : current.videoUrl || '';
    const videoPoster =
      body.videoPoster !== undefined ? sanitizeSafeMediaUrl(body.videoPoster) : current.videoPoster || '';

    const badges = Array.isArray(body.badges)
      ? body.badges.filter((b) => b === 'New' || b === 'Bestseller' || b === 'Exclusive')
      : current.badges;
    const isFeatured = typeof body.isFeatured === 'boolean' ? body.isFeatured : Boolean(current.isFeatured);
    const isExclusive =
      typeof body.isExclusive === 'boolean' ? body.isExclusive : Boolean(current.isExclusive);
    if (isExclusive && !badges.includes('Exclusive')) badges.push('Exclusive');

    const sizes =
      Array.isArray(body.sizes) && body.sizes.length > 0
        ? body.sizes.map((s) => String(s).trim().slice(0, 32)).filter(Boolean)
        : current.sizes || ABAYA_SIZES.map((s) => s.code);

    const fabricSwatches =
      Array.isArray(body.fabricSwatches) && body.fabricSwatches.length > 0
        ? body.fabricSwatches
        : current.fabricSwatches;

    const details = Array.isArray(body.details)
      ? body.details.map((d) => String(d).trim().slice(0, 240)).filter(Boolean)
      : current.details;

    const now = new Date().toISOString();

    runInTransaction((tx) => {
      tx.prepare(
        `UPDATE products SET
          sku = ?, name = ?, description = ?, category = ?, price_usd = ?, sale_price_usd = ?,
          colour = ?, fabric = ?, highlight = ?, embroidery_details = ?, details_json = ?,
          sizes_json = ?, fabric_swatches_json = ?, availability = ?, lead_time_note = ?,
          status = ?, is_featured = ?, is_exclusive = ?, badges_json = ?,
          seo_title = ?, seo_description = ?, image_alt = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        sku || current.sku || '',
        name,
        description,
        category,
        regularPrice,
        salePrice !== null && salePrice > 0 && salePrice < regularPrice ? salePrice : null,
        String(body.colour ?? current.colour).trim().slice(0, 80),
        String(body.fabric ?? current.fabric).trim().slice(0, 160),
        String(body.highlight ?? current.highlight).trim().slice(0, 200),
        String(body.embroideryDetails ?? current.embroideryDetails ?? '').trim().slice(0, 500),
        JSON.stringify(details),
        JSON.stringify(sizes),
        JSON.stringify(fabricSwatches),
        body.availability === 'Ready for Atelier Dispatch' ? 'Ready for Atelier Dispatch' : 'Made to Order',
        String(body.leadTimeNote ?? current.leadTimeNote).trim().slice(0, 240),
        status,
        isFeatured ? 1 : 0,
        isExclusive ? 1 : 0,
        JSON.stringify(badges),
        String(body.seoTitle ?? current.seoTitle ?? '').trim().slice(0, 160),
        String(body.seoDescription ?? current.seoDescription ?? '').trim().slice(0, 240),
        String(body.imageAlt ?? current.imageAlt ?? '').trim().slice(0, 160),
        now,
        productId
      );

      // Sync media rows cleanly
      tx.prepare('DELETE FROM product_media WHERE product_id = ?').run(productId);
      (images.length > 0 ? images : ['/assets/products/queen-mother-lace-abaya-set.jpg']).forEach(
        (imgUrl, idx) => {
          tx.prepare(
            `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
             VALUES (?, ?, 'image', ?, ?, ?, ?)`
          ).run(
            `med-${crypto.randomBytes(6).toString('hex')}`,
            productId,
            imgUrl,
            String(body.imageAlt ?? current.imageAlt ?? `${name} — view ${idx + 1}`).slice(0, 160),
            idx,
            now
          );
        }
      );
      if (videoUrl) {
        tx.prepare(
          `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
           VALUES (?, ?, 'video', ?, ?, ?, ?)`
        ).run(
          `med-${crypto.randomBytes(6).toString('hex')}`,
          productId,
          videoUrl,
          `${name} video`,
          images.length,
          now
        );
      }
      if (videoPoster) {
        tx.prepare(
          `INSERT INTO product_media (id, product_id, media_type, url, alt_text, sort_order, created_at)
           VALUES (?, ?, 'poster', ?, ?, ?, ?)`
        ).run(
          `med-${crypto.randomBytes(6).toString('hex')}`,
          productId,
          videoPoster,
          `${name} poster`,
          images.length + 1,
          now
        );
      }

      // Sync inventory + movement delta if changed
      const invRow = tx
        .prepare('SELECT id, stock_qty FROM inventory WHERE product_id = ? AND variant_id IS NULL LIMIT 1')
        .get(productId) as { id: string; stock_qty: number } | undefined;
      const oldQty = Number(invRow?.stock_qty ?? 0);
      if (invRow) {
        tx.prepare('UPDATE inventory SET stock_qty = ?, low_stock_threshold = ?, updated_at = ? WHERE id = ?').run(
          nextStockQty,
          nextThreshold,
          now,
          invRow.id
        );
      } else {
        tx.prepare(
          'INSERT INTO inventory (id, product_id, variant_id, stock_qty, low_stock_threshold, updated_at) VALUES (?, ?, NULL, ?, ?, ?)'
        ).run(`inv-${productId}`, productId, nextStockQty, nextThreshold, now);
      }
      if (nextStockQty !== oldQty) {
        tx.prepare(
          `INSERT INTO inventory_movements (id, product_id, variant_id, delta_qty, balance_after, reason, reference_id, actor_email, created_at)
           VALUES (?, ?, NULL, ?, ?, 'Product edit stock update', ?, ?, ?)`
        ).run(
          `mov-${crypto.randomBytes(6).toString('hex')}`,
          productId,
          nextStockQty - oldQty,
          nextStockQty,
          sku || productId,
          req.adminUser?.email || 'admin',
          now
        );
      }
    });

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'product_update',
      entityType: 'product',
      entityId: productId,
      summary: `Updated "${name}" (Regular $${regularPrice}${salePrice ? `, Sale $${salePrice}` : ''}, Stock ${nextStockQty}, Status ${status})`,
    });

    const updated = getDbProductBySlug(current.slug);
    res.json({ ok: true, product: updated });
  });

  app.delete('/api/admin/products/:id', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const productId = String(req.params.id || '').trim();
    const archiveOnly = req.query.archive === 'true';
    const db = getDb();
    const row = db
      .prepare('SELECT id, name, slug FROM products WHERE id = ? LIMIT 1')
      .get(productId) as { id: string; name: string; slug: string } | undefined;
    if (!row) {
      res.status(404).json({ ok: false, error: 'Product not found.' });
      return;
    }

    if (archiveOnly) {
      db.prepare("UPDATE products SET status = 'archived', updated_at = ? WHERE id = ?").run(
        new Date().toISOString(),
        productId
      );
    } else {
      if (req.adminUser?.role !== 'super_admin') {
        res.status(403).json({
          ok: false,
          error: 'Only Super Admin may permanently delete catalog products. Use Archive instead.',
        });
        return;
      }
      db.prepare('DELETE FROM products WHERE id = ?').run(productId);
    }

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: archiveOnly ? 'product_archive' : 'product_delete',
      entityType: 'product',
      entityId: productId,
      summary: `${archiveOnly ? 'Archived' : 'Deleted'} product "${row.name}"`,
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 7. INVENTORY MANAGEMENT & MOVEMENTS
  // =========================================================================
  app.get('/api/admin/inventory', requireRole(['super_admin', 'manager', 'staff']), (_req, res) => {
    const db = getDb();
    const items = db
      .prepare(`
        SELECT p.id AS product_id, p.slug, p.sku, p.name, p.category, p.status,
               COALESCE(i.stock_qty, 0) AS stock_qty,
               COALESCE(i.low_stock_threshold, 3) AS low_stock_threshold,
               i.updated_at
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id AND i.variant_id IS NULL
        ORDER BY stock_qty ASC, p.name ASC
      `)
      .all();

    const movements = db
      .prepare(`
        SELECT m.*, p.name AS product_name, p.sku
        FROM inventory_movements m
        JOIN products p ON p.id = m.product_id
        ORDER BY m.created_at DESC
        LIMIT 80
      `)
      .all();

    res.json({ ok: true, items, movements });
  });

  app.post('/api/admin/inventory/adjust', requireRole(['super_admin', 'manager', 'staff']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as {
      productId?: unknown;
      delta?: unknown;
      setQty?: unknown;
      lowStockThreshold?: unknown;
      reason?: unknown;
    };
    const productId = String(body.productId ?? '').trim();
    const reason = String(body.reason ?? 'Manual stock adjustment').trim().slice(0, 160) || 'Manual stock adjustment';

    const db = getDb();
    const product = db
      .prepare('SELECT id, name, sku, status FROM products WHERE id = ? LIMIT 1')
      .get(productId) as { id: string; name: string; sku: string; status: ProductStatus } | undefined;
    if (!product) {
      res.status(404).json({ ok: false, error: 'Product not found.' });
      return;
    }

    const invRow = db
      .prepare('SELECT id, stock_qty, low_stock_threshold FROM inventory WHERE product_id = ? AND variant_id IS NULL LIMIT 1')
      .get(productId) as { id: string; stock_qty: number; low_stock_threshold: number } | undefined;
    const currentQty = Number(invRow?.stock_qty ?? 0);
    const nextQty =
      body.setQty !== undefined
        ? Math.max(0, Math.round(Number(body.setQty)))
        : Math.max(0, currentQty + Math.round(Number(body.delta ?? 0)));
    const nextThreshold =
      body.lowStockThreshold !== undefined
        ? Math.max(0, Math.round(Number(body.lowStockThreshold)))
        : Number(invRow?.low_stock_threshold ?? 3);
    const delta = nextQty - currentQty;
    const now = new Date().toISOString();

    runInTransaction((tx) => {
      if (invRow) {
        tx.prepare('UPDATE inventory SET stock_qty = ?, low_stock_threshold = ?, updated_at = ? WHERE id = ?').run(
          nextQty,
          nextThreshold,
          now,
          invRow.id
        );
      } else {
        tx.prepare(
          'INSERT INTO inventory (id, product_id, variant_id, stock_qty, low_stock_threshold, updated_at) VALUES (?, ?, NULL, ?, ?, ?)'
        ).run(`inv-${productId}`, productId, nextQty, nextThreshold, now);
      }

      if (nextQty === 0 && product.status === 'active') {
        tx.prepare("UPDATE products SET status = 'out_of_stock', updated_at = ? WHERE id = ?").run(now, productId);
      } else if (nextQty > 0 && product.status === 'out_of_stock') {
        tx.prepare("UPDATE products SET status = 'active', updated_at = ? WHERE id = ?").run(now, productId);
      }

      tx.prepare(
        `INSERT INTO inventory_movements (id, product_id, variant_id, delta_qty, balance_after, reason, reference_id, actor_email, created_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?)`
      ).run(
        `mov-${crypto.randomBytes(6).toString('hex')}`,
        productId,
        delta,
        nextQty,
        reason,
        product.sku,
        req.adminUser?.email || 'staff',
        now
      );
    });

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'staff',
      action: 'inventory_adjust',
      entityType: 'inventory',
      entityId: productId,
      summary: `Adjusted "${product.name}" stock ${delta >= 0 ? `+${delta}` : delta} → ${nextQty} (${reason})`,
    });

    res.json({ ok: true, stockQty: nextQty, lowStockThreshold: nextThreshold });
  });

  // =========================================================================
  // 8. ORDER MANAGEMENT, PAYMENTS, SHIPPING, INVOICE & CSV EXPORT
  // =========================================================================
  app.get('/api/admin/orders', requireRole(['super_admin', 'manager', 'staff']), (req, res) => {
    const search = String(req.query.q ?? '').trim().toLowerCase();
    const status = String(req.query.status ?? '').trim();
    const paymentStatus = String(req.query.paymentStatus ?? '').trim();
    const dateFrom = String(req.query.from ?? '').trim();
    const dateTo = String(req.query.to ?? '').trim();

    const db = getDb();
    const rows = db
      .prepare(`
        SELECT o.*,
               s.courier_name, s.tracking_number, s.delivery_status, s.estimated_dispatch, s.shipped_at, s.delivered_at
        FROM orders o
        LEFT JOIN shipping_tracking s ON s.order_id = o.id
        ORDER BY o.created_at DESC
      `)
      .all() as Array<Record<string, unknown>>;

    const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

    const enriched = rows
      .map((r) => {
        let customer: Record<string, string> = {};
        try {
          customer = JSON.parse(String(r.customer_snapshot_json || '{}'));
        } catch {
          customer = {};
        }
        const items = itemStmt.all(String(r.id)) as Array<Record<string, unknown>>;
        return {
          id: String(r.id),
          reference: String(r.reference),
          customerId: r.customer_id ? String(r.customer_id) : null,
          status: String(r.status) as OrderStatus,
          paymentStatus: String(r.payment_status) as PaymentStatus,
          paymentMethod: String(r.payment_method),
          currencyCode: String(r.currency_code),
          discountCode: r.discount_code ? String(r.discount_code) : null,
          discountAmountUsd: Number(r.discount_amount_usd || 0),
          subtotalUsd: Number(r.subtotal_usd || 0),
          totalUsd: Number(r.total_usd || 0),
          formattedTotal: String(r.formatted_total || ''),
          customer,
          notes: String(r.notes || ''),
          internalNotes: String(r.internal_notes || ''),
          courierName: String(r.courier_name || ''),
          trackingNumber: String(r.tracking_number || ''),
          deliveryStatus: String(r.delivery_status || r.status),
          estimatedDispatch: String(r.estimated_dispatch || ''),
          shippedAt: r.shipped_at ? String(r.shipped_at) : null,
          deliveredAt: r.delivered_at ? String(r.delivered_at) : null,
          createdAt: String(r.created_at),
          updatedAt: String(r.updated_at),
          items: items.map((it) => ({
            id: String(it.id),
            slug: String(it.slug),
            name: String(it.product_name),
            sku: String(it.sku || ''),
            size: String(it.size),
            qty: Number(it.qty || 1),
            colour: String(it.colour),
            colourCode: String(it.colour_code),
            unitPriceUsd: Number(it.unit_price_usd || 0),
            lineTotalUsd: Number(it.line_total_usd || 0),
            customisationNote: String(it.customisation_note || ''),
          })),
        };
      })
      .filter((o) => {
        if (status && status !== 'all' && o.status !== status) return false;
        if (paymentStatus && paymentStatus !== 'all' && o.paymentStatus !== paymentStatus) return false;
        if (dateFrom && o.createdAt.slice(0, 10) < dateFrom) return false;
        if (dateTo && o.createdAt.slice(0, 10) > dateTo) return false;
        if (search) {
          const hay = [
            o.reference,
            o.customer.fullName,
            o.customer.email,
            o.customer.phone,
            o.customer.city,
            o.customer.country,
            o.trackingNumber,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    res.json({ ok: true, orders: enriched });
  });

  app.get('/api/admin/orders/export.csv', requireRole(['super_admin', 'manager', 'staff']), (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT o.*, s.courier_name, s.tracking_number
        FROM orders o
        LEFT JOIN shipping_tracking s ON s.order_id = o.id
        ORDER BY o.created_at DESC
      `)
      .all() as Array<Record<string, unknown>>;

    const headers = [
      'Order Reference',
      'Date',
      'Customer Name',
      'Email',
      'Phone',
      'Destination',
      'Status',
      'Payment Status',
      'Payment Method',
      'Discount Code',
      'Total USD',
      'Formatted Total',
      'Courier',
      'Tracking Number',
    ];
    const lines = [headers.map(escapeCsvCell).join(',')];

    for (const r of rows) {
      let c: Record<string, string> = {};
      try {
        c = JSON.parse(String(r.customer_snapshot_json || '{}'));
      } catch {
        c = {};
      }
      lines.push(
        [
          r.reference,
          String(r.created_at).slice(0, 19),
          c.fullName || '',
          c.email || '',
          c.phone || '',
          `${c.city || ''}, ${c.country || ''}`,
          r.status,
          r.payment_status,
          r.payment_method,
          r.discount_code || '',
          r.total_usd,
          r.formatted_total,
          r.courier_name || '',
          r.tracking_number || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="maison-shamima-orders.csv"');
    res.send(lines.join('\n'));
  });

  app.patch('/api/admin/orders/:id', requireRole(['super_admin', 'manager', 'staff']), (req: AuthedRequest, res) => {
    const orderId = String(req.params.id || '').trim();
    const body = (req.body || {}) as {
      status?: unknown;
      paymentStatus?: unknown;
      courierName?: unknown;
      trackingNumber?: unknown;
      estimatedDispatch?: unknown;
      internalNotes?: unknown;
    };

    const db = getDb();
    const orderRow = db
      .prepare('SELECT * FROM orders WHERE id = ? LIMIT 1')
      .get(orderId) as Record<string, unknown> | undefined;
    if (!orderRow) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }

    const oldStatus = String(orderRow.status) as OrderStatus;
    const nextStatus =
      body.status && VALID_ORDER_STATUSES.has(String(body.status) as OrderStatus)
        ? (String(body.status) as OrderStatus)
        : oldStatus;
    const nextPaymentStatus =
      body.paymentStatus && VALID_PAYMENT_STATUSES.has(String(body.paymentStatus) as PaymentStatus)
        ? (String(body.paymentStatus) as PaymentStatus)
        : (String(orderRow.payment_status) as PaymentStatus);
    const nextNotes =
      body.internalNotes !== undefined
        ? String(body.internalNotes).trim().slice(0, 1500)
        : String(orderRow.internal_notes || '');

    const now = new Date().toISOString();

    runInTransaction((tx) => {
      tx.prepare(
        'UPDATE orders SET status = ?, payment_status = ?, internal_notes = ?, updated_at = ? WHERE id = ?'
      ).run(nextStatus, nextPaymentStatus, nextNotes, now, orderId);

      tx.prepare('UPDATE payments SET status = ?, paid_at = COALESCE(paid_at, ?), updated_at = ? WHERE order_id = ?').run(
        nextPaymentStatus,
        nextPaymentStatus === 'paid' ? now : null,
        now,
        orderId
      );

      const shipRow = tx
        .prepare('SELECT * FROM shipping_tracking WHERE order_id = ? LIMIT 1')
        .get(orderId) as Record<string, unknown> | undefined;

      const courierName =
        body.courierName !== undefined
          ? String(body.courierName).trim().slice(0, 120)
          : String(shipRow?.courier_name || '');
      const trackingNumber =
        body.trackingNumber !== undefined
          ? String(body.trackingNumber).trim().slice(0, 120)
          : String(shipRow?.tracking_number || '');
      const estimatedDispatch =
        body.estimatedDispatch !== undefined
          ? String(body.estimatedDispatch).trim().slice(0, 120)
          : String(shipRow?.estimated_dispatch || '');
      const shippedAt =
        nextStatus === 'shipped'
          ? (shipRow?.shipped_at ? String(shipRow.shipped_at) : now)
          : (shipRow?.shipped_at ? String(shipRow.shipped_at) : null);
      const deliveredAt =
        nextStatus === 'delivered'
          ? (shipRow?.delivered_at ? String(shipRow.delivered_at) : now)
          : (shipRow?.delivered_at ? String(shipRow.delivered_at) : null);

      if (shipRow) {
        tx.prepare(
          `UPDATE shipping_tracking
           SET courier_name = ?, tracking_number = ?, delivery_status = ?, estimated_dispatch = ?,
               shipped_at = ?, delivered_at = ?, updated_at = ?
           WHERE order_id = ?`
        ).run(
          courierName,
          trackingNumber,
          nextStatus,
          estimatedDispatch,
          shippedAt,
          deliveredAt,
          now,
          orderId
        );
      } else {
        tx.prepare(
          `INSERT INTO shipping_tracking (id, order_id, courier_name, tracking_number, delivery_status, estimated_dispatch, shipped_at, delivered_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          `shp-${crypto.randomBytes(6).toString('hex')}`,
          orderId,
          courierName,
          trackingNumber,
          nextStatus,
          estimatedDispatch,
          shippedAt,
          deliveredAt,
          now
        );
      }

      // If transitioning to cancelled from non-cancelled, restore stock atomically
      if (oldStatus !== 'cancelled' && nextStatus === 'cancelled') {
        const items = tx
          .prepare('SELECT product_id, qty FROM order_items WHERE order_id = ?')
          .all(orderId) as Array<{ product_id: string | null; qty: number }>;
        for (const it of items) {
          if (!it.product_id) continue;
          const inv = tx
            .prepare('SELECT id, stock_qty FROM inventory WHERE product_id = ? AND variant_id IS NULL LIMIT 1')
            .get(it.product_id) as { id: string; stock_qty: number } | undefined;
          if (inv) {
            const restored = Number(inv.stock_qty) + Number(it.qty);
            tx.prepare('UPDATE inventory SET stock_qty = ?, updated_at = ? WHERE id = ?').run(
              restored,
              now,
              inv.id
            );
            tx.prepare("UPDATE products SET status = 'active', updated_at = ? WHERE id = ? AND status = 'out_of_stock'").run(
              now,
              it.product_id
            );
            tx.prepare(
              `INSERT INTO inventory_movements (id, product_id, variant_id, delta_qty, balance_after, reason, reference_id, actor_email, created_at)
               VALUES (?, ?, NULL, ?, ?, 'Order cancellation restock', ?, ?, ?)`
            ).run(
              `mov-${crypto.randomBytes(6).toString('hex')}`,
              it.product_id,
              Number(it.qty),
              restored,
              String(orderRow.reference),
              req.adminUser?.email || 'staff',
              now
            );
          }
        }
      }
    });

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'staff',
      action: 'order_update',
      entityType: 'order',
      entityId: orderId,
      summary: `Updated order ${String(orderRow.reference)}: ${nextStatus} · payment: ${nextPaymentStatus}`,
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 9. CUSTOMERS MANAGEMENT
  // =========================================================================
  app.get('/api/admin/customers', requireRole(['super_admin', 'manager', 'staff']), (req, res) => {
    const search = String(req.query.q ?? '').trim().toLowerCase();
    const db = getDb();
    const rows = db
      .prepare(`
        SELECT c.*,
               COUNT(DISTINCT CASE WHEN o.status != 'cancelled' THEN o.id END) AS order_count,
               COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_usd ELSE 0 END), 0) AS total_spent_usd,
               MAX(o.created_at) AS last_order_at,
               (SELECT COUNT(*) FROM customer_enquiries e WHERE e.customer_id = c.id) AS enquiry_count
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
        GROUP BY c.id
        ORDER BY total_spent_usd DESC, c.created_at DESC
      `)
      .all() as Array<Record<string, unknown>>;

    const filtered = rows
      .map((r) => ({
        id: String(r.id),
        email: String(r.email),
        fullName: String(r.full_name),
        phone: String(r.phone || ''),
        country: String(r.country || ''),
        city: String(r.city || ''),
        postalCode: String(r.postal_code || ''),
        address: String(r.address || ''),
        notes: String(r.notes || ''),
        tags: String(r.tags || ''),
        orderCount: Number(r.order_count || 0),
        totalSpentUsd: Number(r.total_spent_usd || 0),
        lastOrderAt: r.last_order_at ? String(r.last_order_at) : null,
        enquiryCount: Number(r.enquiry_count || 0),
        createdAt: String(r.created_at),
      }))
      .filter((c) => {
        if (!search) return true;
        return `${c.fullName} ${c.email} ${c.phone} ${c.country} ${c.city}`
          .toLowerCase()
          .includes(search);
      });

    res.json({ ok: true, customers: filtered });
  });

  app.get('/api/admin/customers/:id', requireRole(['super_admin', 'manager', 'staff']), (req, res) => {
    const id = String(req.params.id || '').trim();
    const db = getDb();
    const customer = db.prepare('SELECT * FROM customers WHERE id = ? LIMIT 1').get(id);
    if (!customer) {
      res.status(404).json({ ok: false, error: 'Customer not found.' });
      return;
    }
    const orders = db
      .prepare('SELECT id, reference, status, payment_status, total_usd, formatted_total, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC')
      .all(id);
    const enquiries = db
      .prepare('SELECT id, reference, kind, status, subject, garment, message, created_at FROM customer_enquiries WHERE customer_id = ? ORDER BY created_at DESC')
      .all(id);
    res.json({ ok: true, customer, orders, enquiries });
  });

  app.patch('/api/admin/customers/:id', requireRole(['super_admin', 'manager', 'staff']), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body || {}) as { notes?: unknown; tags?: unknown };
    const db = getDb();
    const existing = db.prepare('SELECT email FROM customers WHERE id = ? LIMIT 1').get(id) as
      | { email: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Customer not found.' });
      return;
    }
    const notes = String(body.notes ?? '').trim().slice(0, 1500);
    const tags = String(body.tags ?? '').trim().slice(0, 200);
    db.prepare('UPDATE customers SET notes = ?, tags = ?, updated_at = ? WHERE id = ?').run(
      notes,
      tags,
      new Date().toISOString(),
      id
    );

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'staff',
      action: 'customer_note',
      entityType: 'customer',
      entityId: id,
      summary: `Updated VIP profile notes for ${existing.email}`,
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 10. DISCOUNTS & OFFERS MANAGEMENT
  // =========================================================================
  app.get('/api/admin/discounts', requireRole(['super_admin', 'manager']), (_req, res) => {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM discounts ORDER BY created_at DESC').all() as Array<
      Record<string, unknown>
    >;
    res.json({
      ok: true,
      discounts: rows.map((r) => ({
        id: String(r.id),
        code: String(r.code),
        title: String(r.title),
        discountType: String(r.discount_type) as 'percentage' | 'fixed',
        value: Number(r.value),
        minOrderUsd: Number(r.min_order_usd || 0),
        usageLimit: r.usage_limit !== null && r.usage_limit !== undefined ? Number(r.usage_limit) : null,
        usedCount: Number(r.used_count || 0),
        startsAt: r.starts_at ? String(r.starts_at) : null,
        expiresAt: r.expires_at ? String(r.expires_at) : null,
        isActive: Boolean(Number(r.is_active)),
        createdAt: String(r.created_at),
      })),
    });
  });

  app.post('/api/admin/discounts', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const code = String(body.code ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32);
    const title = String(body.title ?? '').trim().slice(0, 120) || code;
    const discountType = body.discountType === 'fixed' ? 'fixed' : 'percentage';
    const value = Number(body.value ?? 0);
    const minOrderUsd = Math.max(0, Number(body.minOrderUsd ?? 0) || 0);
    const usageLimit =
      body.usageLimit !== undefined && body.usageLimit !== null && body.usageLimit !== ''
        ? Math.max(1, Math.round(Number(body.usageLimit)))
        : null;
    const startsAt = body.startsAt ? String(body.startsAt).trim().slice(0, 40) : null;
    const expiresAt = body.expiresAt ? String(body.expiresAt).trim().slice(0, 40) : null;
    const isActive = body.isActive === false ? 0 : 1;

    if (!code || code.length < 3) {
      res.status(400).json({ ok: false, error: 'Discount code must be at least 3 alphanumeric characters.' });
      return;
    }
    if (!Number.isFinite(value) || value <= 0 || (discountType === 'percentage' && value > 90)) {
      res.status(400).json({
        ok: false,
        error:
          discountType === 'percentage'
            ? 'Percentage discount must be between 1% and 90%.'
            : 'Fixed discount must be greater than $0.',
      });
      return;
    }

    const db = getDb();
    if (db.prepare('SELECT id FROM discounts WHERE code = ? LIMIT 1').get(code)) {
      res.status(409).json({ ok: false, error: `Discount code ${code} already exists.` });
      return;
    }

    const id = `dsc-${crypto.randomBytes(6).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO discounts (id, code, title, discount_type, value, min_order_usd, usage_limit, used_count, starts_at, expires_at, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
    ).run(id, code, title, discountType, value, minOrderUsd, usageLimit, startsAt, expiresAt, isActive, now, now);

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'discount_create',
      entityType: 'discount',
      entityId: id,
      summary: `Created promotion ${code} (${discountType === 'percentage' ? `${value}%` : `$${value}`})`,
    });

    res.status(201).json({ ok: true, id, code });
  });

  app.patch('/api/admin/discounts/:id', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body || {}) as { isActive?: unknown };
    const db = getDb();
    const row = db.prepare('SELECT code, is_active FROM discounts WHERE id = ? LIMIT 1').get(id) as
      | { code: string; is_active: number }
      | undefined;
    if (!row) {
      res.status(404).json({ ok: false, error: 'Discount not found.' });
      return;
    }
    const nextActive = typeof body.isActive === 'boolean' ? (body.isActive ? 1 : 0) : row.is_active ? 0 : 1;
    db.prepare('UPDATE discounts SET is_active = ?, updated_at = ? WHERE id = ?').run(
      nextActive,
      new Date().toISOString(),
      id
    );
    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'discount_toggle',
      entityType: 'discount',
      entityId: id,
      summary: `${nextActive ? 'Enabled' : 'Disabled'} discount code ${row.code}`,
    });
    res.json({ ok: true, isActive: Boolean(nextActive) });
  });

  app.delete('/api/admin/discounts/:id', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const db = getDb();
    const row = db.prepare('SELECT code FROM discounts WHERE id = ? LIMIT 1').get(id) as
      | { code: string }
      | undefined;
    if (!row) {
      res.status(404).json({ ok: false, error: 'Discount not found.' });
      return;
    }
    db.prepare('DELETE FROM discounts WHERE id = ?').run(id);
    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'discount_delete',
      entityType: 'discount',
      entityId: id,
      summary: `Deleted discount code ${row.code}`,
    });
    res.json({ ok: true });
  });

  // =========================================================================
  // 11. WEBSITE CONTENT CMS + WHATSAPP BUSINESS API SETTINGS
  // =========================================================================
  app.get('/api/admin/content', requireRole(['super_admin', 'manager']), (_req, res) => {
    const db = getDb();
    const content = getWebsiteContent();
    const waRow = db
      .prepare("SELECT content_json FROM site_content WHERE key = 'whatsapp_business_api' LIMIT 1")
      .get() as { content_json?: string } | undefined;
    let waSettings = {
      enabled: false,
      phoneNumberId: '',
      businessAccountId: '',
      approved: false,
      hasToken: false,
    };
    if (waRow?.content_json) {
      try {
        const parsed = JSON.parse(waRow.content_json) as Record<string, unknown>;
        waSettings = {
          enabled: Boolean(parsed.enabled),
          phoneNumberId: String(parsed.phoneNumberId || ''),
          businessAccountId: String(parsed.businessAccountId || ''),
          approved: Boolean(parsed.approved),
          hasToken: Boolean(parsed.accessToken),
        };
      } catch {
        // Ignore
      }
    }
    res.json({ ok: true, content, whatsappBusinessApi: waSettings });
  });

  app.put('/api/admin/content', requireRole(['super_admin', 'manager']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as { content?: Partial<WebsiteContentConfig> };
    const current = getWebsiteContent();
    const incoming = body.content || {};

    const cleanLoc = (v: unknown, def: { en: string; ar: string }) => {
      const obj = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
      return {
        en: String(obj.en ?? def.en).trim().slice(0, 1200) || def.en,
        ar: String(obj.ar ?? def.ar).trim().slice(0, 1200) || def.ar,
      };
    };

    const next: WebsiteContentConfig = {
      announcementBar: cleanLoc(incoming.announcementBar, current.announcementBar),
      hero: {
        title: cleanLoc(incoming.hero?.title, current.hero.title),
        statement: cleanLoc(incoming.hero?.statement, current.hero.statement),
        body: cleanLoc(incoming.hero?.body, current.hero.body),
        ctaDiscover: cleanLoc(incoming.hero?.ctaDiscover, current.hero.ctaDiscover),
        ctaBespoke: cleanLoc(incoming.hero?.ctaBespoke, current.hero.ctaBespoke),
        heroImage:
          sanitizeSafeMediaUrl(incoming.hero?.heroImage) ||
          current.hero.heroImage ||
          DEFAULT_WEBSITE_CONTENT.hero.heroImage,
      },
      promotionalBanner: {
        enabled:
          typeof incoming.promotionalBanner?.enabled === 'boolean'
            ? incoming.promotionalBanner.enabled
            : current.promotionalBanner.enabled,
        eyebrow: cleanLoc(incoming.promotionalBanner?.eyebrow, current.promotionalBanner.eyebrow),
        headline: cleanLoc(incoming.promotionalBanner?.headline, current.promotionalBanner.headline),
        body: cleanLoc(incoming.promotionalBanner?.body, current.promotionalBanner.body),
        ctaLabel: cleanLoc(incoming.promotionalBanner?.ctaLabel, current.promotionalBanner.ctaLabel),
        ctaLink:
          String(incoming.promotionalBanner?.ctaLink ?? current.promotionalBanner.ctaLink).startsWith('/')
            ? String(incoming.promotionalBanner?.ctaLink ?? current.promotionalBanner.ctaLink).slice(0, 120)
            : '/shop',
      },
      featuredCollection: {
        slug: VALID_CATEGORIES.has(String(incoming.featuredCollection?.slug) as CollectionSlug)
          ? (String(incoming.featuredCollection?.slug) as CollectionSlug)
          : current.featuredCollection.slug,
        eyebrow: cleanLoc(incoming.featuredCollection?.eyebrow, current.featuredCollection.eyebrow),
        title: cleanLoc(incoming.featuredCollection?.title, current.featuredCollection.title),
        subtitle: cleanLoc(incoming.featuredCollection?.subtitle, current.featuredCollection.subtitle),
      },
      storyContent: {
        eyebrow: cleanLoc(incoming.storyContent?.eyebrow, current.storyContent.eyebrow),
        headline: cleanLoc(incoming.storyContent?.headline, current.storyContent.headline),
        intro: cleanLoc(incoming.storyContent?.intro, current.storyContent.intro),
        paragraphOne: cleanLoc(incoming.storyContent?.paragraphOne, current.storyContent.paragraphOne),
        paragraphTwo: cleanLoc(incoming.storyContent?.paragraphTwo, current.storyContent.paragraphTwo),
        quote: cleanLoc(incoming.storyContent?.quote, current.storyContent.quote),
      },
      contactDetails: {
        email: String(incoming.contactDetails?.email ?? current.contactDetails.email).trim().slice(0, 150),
        whatsappNumber: String(
          incoming.contactDetails?.whatsappNumber ?? current.contactDetails.whatsappNumber
        )
          .replace(/[^\d]/g, '')
          .slice(0, 20),
        whatsappDisplay: String(
          incoming.contactDetails?.whatsappDisplay ?? current.contactDetails.whatsappDisplay
        )
          .trim()
          .slice(0, 32),
        studioHours: cleanLoc(incoming.contactDetails?.studioHours, current.contactDetails.studioHours),
        atelierLocation: cleanLoc(
          incoming.contactDetails?.atelierLocation,
          current.contactDetails.atelierLocation
        ),
        instagramUrl:
          sanitizeSafeMediaUrl(incoming.contactDetails?.instagramUrl) ||
          current.contactDetails.instagramUrl,
        tiktokUrl:
          sanitizeSafeMediaUrl(incoming.contactDetails?.tiktokUrl) ||
          current.contactDetails.tiktokUrl,
        pinterestUrl:
          sanitizeSafeMediaUrl(incoming.contactDetails?.pinterestUrl) ||
          current.contactDetails.pinterestUrl,
      },
      footerContent: {
        newsletterTitle: cleanLoc(
          incoming.footerContent?.newsletterTitle,
          current.footerContent.newsletterTitle
        ),
        newsletterBody: cleanLoc(
          incoming.footerContent?.newsletterBody,
          current.footerContent.newsletterBody
        ),
        tagline: cleanLoc(incoming.footerContent?.tagline, current.footerContent.tagline),
        rights: cleanLoc(incoming.footerContent?.rights, current.footerContent.rights),
      },
    };

    const db = getDb();
    db.prepare(
      `INSERT INTO site_content (key, section, content_json, updated_by, updated_at)
       VALUES ('storefront', 'global', ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         content_json = excluded.content_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    ).run(JSON.stringify(next), req.adminUser?.email || 'admin', new Date().toISOString());

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'manager',
      action: 'content_publish',
      entityType: 'site_content',
      entityId: 'storefront',
      summary: 'Published bilingual website content updates to live storefront',
    });

    res.json({ ok: true, content: next });
  });

  app.put('/api/admin/whatsapp-business', requireRole(['super_admin']), (req: AuthedRequest, res) => {
    const body = (req.body || {}) as {
      enabled?: unknown;
      phoneNumberId?: unknown;
      businessAccountId?: unknown;
      accessToken?: unknown;
      approved?: unknown;
    };
    const db = getDb();
    const existing = db
      .prepare("SELECT content_json FROM site_content WHERE key = 'whatsapp_business_api' LIMIT 1")
      .get() as { content_json?: string } | undefined;
    let prev: Record<string, unknown> = {};
    if (existing?.content_json) {
      try {
        prev = JSON.parse(existing.content_json);
      } catch {
        prev = {};
      }
    }

    const approved = Boolean(body.approved);
    const enabled = Boolean(body.enabled) && approved;
    const nextToken =
      typeof body.accessToken === 'string' && body.accessToken.trim().length > 0
        ? body.accessToken.trim().slice(0, 500)
        : String(prev.accessToken || '');

    const saved = {
      enabled,
      approved,
      phoneNumberId: String(body.phoneNumberId ?? prev.phoneNumberId ?? '').trim().slice(0, 120),
      businessAccountId: String(body.businessAccountId ?? prev.businessAccountId ?? '').trim().slice(0, 120),
      accessToken: nextToken,
    };

    db.prepare(
      `INSERT INTO site_content (key, section, content_json, updated_by, updated_at)
       VALUES ('whatsapp_business_api', 'integrations', ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         content_json = excluded.content_json,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`
    ).run(JSON.stringify(saved), req.adminUser?.email || 'super_admin', new Date().toISOString());

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'super_admin',
      action: 'whatsapp_api_update',
      entityType: 'integration',
      entityId: 'whatsapp_business_api',
      summary: `Updated WhatsApp Business API (${approved ? 'Approved' : 'Pending Approval'}, ${enabled ? 'Enabled' : 'Disabled'})`,
    });

    res.json({
      ok: true,
      whatsappBusinessApi: {
        enabled: saved.enabled,
        approved: saved.approved,
        phoneNumberId: saved.phoneNumberId,
        businessAccountId: saved.businessAccountId,
        hasToken: Boolean(saved.accessToken),
      },
    });
  });

  // =========================================================================
  // 12. ENQUIRIES & BESPOKE / WHOLESALE MANAGEMENT
  // =========================================================================
  app.get('/api/admin/enquiries', requireRole(['super_admin', 'manager', 'staff']), (req, res) => {
    const kind = String(req.query.kind ?? 'all').trim();
    const status = String(req.query.status ?? 'all').trim();
    const search = String(req.query.q ?? '').trim().toLowerCase();

    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM customer_enquiries ORDER BY created_at DESC')
      .all() as Array<Record<string, unknown>>;

    const enquiries = rows
      .map((r) => {
        let details: Record<string, string> = {};
        try {
          details = JSON.parse(String(r.details_json || '{}'));
        } catch {
          details = {};
        }
        return {
          id: String(r.id),
          reference: String(r.reference),
          kind: String(r.kind),
          status: String(r.status),
          clientName: String(r.client_name || ''),
          clientEmail: String(r.client_email || ''),
          clientPhone: String(r.client_phone || ''),
          country: String(r.country || ''),
          garment: String(r.garment || ''),
          subject: String(r.subject || ''),
          message: String(r.message || ''),
          details,
          internalNotes: String(r.internal_notes || ''),
          createdAt: String(r.created_at),
          updatedAt: String(r.updated_at),
        };
      })
      .filter((e) => {
        if (kind !== 'all' && e.kind !== kind) return false;
        if (status !== 'all' && e.status !== status) return false;
        if (search) {
          const hay = `${e.reference} ${e.clientName} ${e.clientEmail} ${e.garment} ${e.subject} ${e.message}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    res.json({ ok: true, enquiries });
  });

  app.patch('/api/admin/enquiries/:id', requireRole(['super_admin', 'manager', 'staff']), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const body = (req.body || {}) as { status?: unknown; internalNotes?: unknown };
    const db = getDb();
    const row = db
      .prepare('SELECT reference, status, internal_notes FROM customer_enquiries WHERE id = ? LIMIT 1')
      .get(id) as { reference: string; status: string; internal_notes: string } | undefined;
    if (!row) {
      res.status(404).json({ ok: false, error: 'Enquiry not found.' });
      return;
    }

    const nextStatus =
      body.status && VALID_ENQUIRY_STATUSES.has(String(body.status))
        ? String(body.status)
        : row.status;
    const nextNotes =
      body.internalNotes !== undefined
        ? String(body.internalNotes).trim().slice(0, 1500)
        : row.internal_notes;

    db.prepare(
      'UPDATE customer_enquiries SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?'
    ).run(nextStatus, nextNotes, new Date().toISOString(), id);

    logAdminActivity({
      adminUserId: req.adminUser?.sub,
      actorEmail: req.adminUser?.email || '',
      actorRole: req.adminUser?.role || 'staff',
      action: 'enquiry_update',
      entityType: 'enquiry',
      entityId: id,
      summary: `Updated enquiry ${row.reference} to ${nextStatus}`,
    });

    res.json({ ok: true });
  });

  // =========================================================================
  // 13. REPORTS & CSV EXPORTS (Revenue, Orders, Bestsellers, Customers, Inventory)
  // =========================================================================
  app.get('/api/admin/reports', requireRole(['super_admin', 'manager']), (req, res) => {
    const from = String(req.query.from ?? '').trim();
    const to = String(req.query.to ?? '').trim();
    const db = getDb();

    const dateFilterSql =
      from && to
        ? "AND substr(o.created_at, 1, 10) >= ? AND substr(o.created_at, 1, 10) <= ?"
        : from
          ? 'AND substr(o.created_at, 1, 10) >= ?'
          : to
            ? 'AND substr(o.created_at, 1, 10) <= ?'
            : '';
    const dateParams = from && to ? [from, to] : from ? [from] : to ? [to] : [];

    const revenueSummary = db
      .prepare(`
        SELECT
          COUNT(*) AS totalOrders,
          COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_usd ELSE 0 END), 0) AS netRevenueUsd,
          COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.discount_amount_usd ELSE 0 END), 0) AS discountsGrantedUsd,
          COALESCE(AVG(CASE WHEN o.status != 'cancelled' THEN o.total_usd END), 0) AS avgOrderValueUsd
        FROM orders o
        WHERE 1=1 ${dateFilterSql}
      `)
      .get(...dateParams) as Record<string, unknown>;

    const bestsellers = db
      .prepare(`
        SELECT oi.slug, oi.product_name, oi.sku,
               SUM(oi.qty) AS units_sold,
               SUM(oi.line_total_usd) AS revenue_usd
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status != 'cancelled' ${dateFilterSql}
        GROUP BY oi.slug, oi.product_name, oi.sku
        ORDER BY units_sold DESC, revenue_usd DESC
        LIMIT 15
      `)
      .all(...dateParams);

    const customerReport = db
      .prepare(`
        SELECT c.full_name, c.email, c.country, c.city,
               COUNT(o.id) AS orders_count,
               COALESCE(SUM(o.total_usd), 0) AS total_spent_usd
        FROM customers c
        JOIN orders o ON o.customer_id = c.id
        WHERE o.status != 'cancelled' ${dateFilterSql}
        GROUP BY c.id
        ORDER BY total_spent_usd DESC
        LIMIT 20
      `)
      .all(...dateParams);

    const inventoryReport = db
      .prepare(`
        SELECT p.sku, p.name, p.category, p.status, p.price_usd,
               COALESCE(i.stock_qty, 0) AS stock_qty,
               COALESCE(i.low_stock_threshold, 3) AS low_stock_threshold,
               (COALESCE(i.stock_qty, 0) * p.price_usd) AS stock_value_usd
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id AND i.variant_id IS NULL
        ORDER BY stock_qty ASC, stock_value_usd DESC
      `)
      .all();

    res.json({
      ok: true,
      reports: {
        revenueSummary: {
          totalOrders: Number(revenueSummary?.totalOrders || 0),
          netRevenueUsd: Number(revenueSummary?.netRevenueUsd || 0),
          discountsGrantedUsd: Number(revenueSummary?.discountsGrantedUsd || 0),
          avgOrderValueUsd: Math.round(Number(revenueSummary?.avgOrderValueUsd || 0)),
        },
        bestsellers,
        customerReport,
        inventoryReport,
      },
    });
  });

  app.get('/api/admin/reports/export.csv', requireRole(['super_admin', 'manager']), (req, res) => {
    const type = String(req.query.type ?? 'inventory');
    const db = getDb();

    if (type === 'bestsellers') {
      const rows = db
        .prepare(`
          SELECT oi.sku, oi.product_name, SUM(oi.qty) AS units_sold, SUM(oi.line_total_usd) AS revenue_usd
          FROM order_items oi
          JOIN orders o ON o.id = oi.order_id
          WHERE o.status != 'cancelled'
          GROUP BY oi.slug, oi.product_name, oi.sku
          ORDER BY units_sold DESC
        `)
        .all() as Array<Record<string, unknown>>;
      const lines = [['SKU', 'Product Name', 'Units Sold', 'Revenue USD'].map(escapeCsvCell).join(',')];
      rows.forEach((r) => {
        lines.push([r.sku, r.product_name, r.units_sold, r.revenue_usd].map(escapeCsvCell).join(','));
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="maison-shamima-bestsellers.csv"');
      res.send(lines.join('\n'));
      return;
    }

    if (type === 'customers') {
      const rows = db
        .prepare(`
          SELECT c.full_name, c.email, c.phone, c.country, c.city,
                 COUNT(DISTINCT o.id) AS orders_count,
                 COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_usd ELSE 0 END), 0) AS total_spent_usd
          FROM customers c
          LEFT JOIN orders o ON o.customer_id = c.id
          GROUP BY c.id
          ORDER BY total_spent_usd DESC
        `)
        .all() as Array<Record<string, unknown>>;
      const lines = [
        ['Full Name', 'Email', 'Phone', 'Country', 'City', 'Orders', 'Total Spent USD']
          .map(escapeCsvCell)
          .join(','),
      ];
      rows.forEach((r) => {
        lines.push(
          [r.full_name, r.email, r.phone, r.country, r.city, r.orders_count, r.total_spent_usd]
            .map(escapeCsvCell)
            .join(',')
        );
      });
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="maison-shamima-customers.csv"');
      res.send(lines.join('\n'));
      return;
    }

    // Default: inventory CSV
    const rows = db
      .prepare(`
        SELECT p.sku, p.name, p.category, p.status, p.price_usd,
               COALESCE(i.stock_qty, 0) AS stock_qty,
               COALESCE(i.low_stock_threshold, 3) AS low_stock_threshold
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id AND i.variant_id IS NULL
        ORDER BY stock_qty ASC
      `)
      .all() as Array<Record<string, unknown>>;
    const lines = [
      ['SKU', 'Abaya Name', 'Category', 'Status', 'Price USD', 'Stock Qty', 'Low Stock Threshold']
        .map(escapeCsvCell)
        .join(','),
    ];
    rows.forEach((r) => {
      lines.push(
        [r.sku, r.name, r.category, r.status, r.price_usd, r.stock_qty, r.low_stock_threshold]
          .map(escapeCsvCell)
          .join(',')
      );
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="maison-shamima-inventory.csv"');
    res.send(lines.join('\n'));
  });
}
