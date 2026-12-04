# Security Summary

Following the audit and hardening of the Maison Shamima web application, all critical and medium application-layer risks identified in the codebase were remediated directly in code:

1. **JSON-LD Script Breakout Mitigation (`src/pages/ProductPage.tsx`)**: Escaped `<` characters (`replace(/</g, '\\u003c')`) in inline JSON-LD `<script type="application/ld+json">` serialization so product metadata strings can never break out of the script element context.
2. **HTTP Security Headers (`server.ts`)**: Configured Express middleware setting `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and `Cross-Origin-Opener-Policy: same-origin-allow-popups` (preserving iframe preview and Firebase Auth popup login), while disabling `x-powered-by`.
3. **Brute-Force & Abuse Rate Limiting (`server.ts`)**: Added per-IP sliding-window rate limits to `/api/recolour/admin/login` and `/api/recolour/admin/claim` (max 10 requests / 15 min), `/api/orders` (max 15 requests / 15 min), and `/api/analytics/event` (max 120 requests / min). Increased minimum claimed admin passcode length from 6 to 8 characters.
4. **Trusted Client IP Extraction (`server.ts`)**: Replaced raw `x-forwarded-for` string parsing with Express-normalized `req.ip` (`trust proxy` = `1`) to prevent IP spoofing bypasses of rate limits.
5. **Error Sanitization & Static Upload Hardening (`server.ts`)**: Replaced raw `err.message` JSON leakage in the global 500 handler with a generic message while logging error details server-side. Restricted `/assets/uploads` static serving with `dotfiles: 'ignore'` and `index: false`.
6. **Removed Unused Third-Party Graphics Package (`package.json`, `src/components/Luxury3DScene.tsx`)**: Removed `three` and `@types/three` to reduce bundle surface area.
7. **Dependency & Firestore Rules Verification**:
   - `npx eslint firestore.rules`: Passed with zero findings; role-based access control requires `email_verified == true` and strict ownership checks.
   - `bun audit`: Completed with exit code `0`; two indirect transitive advisories exist inside `@grpc/grpc-js@1.9.16` pulled by `firebase` (`GHSA-m9gg-hp2v-232j`, `GHSA-f596-whhp-79r4`) without a browser runtime exposure path.

## PoC Verification

Live verification against the running Express + Vite server (`http://localhost:3000`):

- **Security Headers Check (`curl -I http://localhost:3000/`)**: Verified presence of `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and absence of `X-Powered-By`.
- **Direct Order Validation & Creation (`POST /api/orders`)**: Verified invalid payloads return HTTP `400` without stack traces; valid checkout payload returns HTTP `201` with server-computed USD total (`getProductBySlug` server-side price lookup ignores any spoofed client pricing).
- **Admin Auth Rate-Limit Check (`POST /api/recolour/admin/login`)**: Verified invalid passcodes return HTTP `401`, and exceeding 10 attempts within the sliding window triggers HTTP `429`.
- **Crawl & Metadata Verification (`GET /robots.txt`, `GET /sitemap.xml`)**: Verified private routes (`/admin`, `/account`, `/checkout`, `/api/`) are disallowed in `robots.txt` and public collections/products are enumerated with valid XML escaping in `sitemap.xml`.
