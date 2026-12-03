# Maison Shamima — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity Ownership**: Every user preference document (`/users/{userId}`), private PII document (`/users/{userId}/private/{infoId}`), wishlist item (`/users/{userId}/wishlist/{productSlug}`), and bag item (`/users/{userId}/bag/{itemKey}`) must be strictly bound to `request.auth.uid == userId`, verified email (`request.auth.token.email_verified == true`), and matching `uid == request.auth.uid` in document payloads.
2. **PII Isolation**: Sensitive fields (`email`, `phone`, `address`, `country`, `fullName`) live exclusively inside `/users/{userId}/private/info` and are never stored in `/users/{userId}` or exposed to non-owners (except verified Atelier administrators for order fulfillment).
3. **Enquiry Lifecycle & Terminal State Locking**: Clients may create `/enquiries/{enquiryId}` only for themselves (`ownerUid == request.auth.uid`) with initial `status == 'received'` and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Only verified Atelier administrators may advance `status` (`received`, `in_review`, `responded`, `closed`). Once `status == 'closed'`, non-admin edits are rejected.
4. **Immutable Fields**: `uid`, `ownerUid`, `createdAt`, `addedAt`, `id`, `reference`, and `kind` are immutable after creation.
5. **Strict Key & Size Enforcement**: Every collection enforces exact `keys().hasAll(...)` / `keys().hasOnly(...)` allowlists on create, `affectedKeys().hasOnly(...)` per named action on update, regex-hardened document IDs (`^[a-zA-Z0-9_\\-]+$`, max 128 chars), and bounded string lengths / numeric ranges to prevent shadow fields and resource exhaustion.
6. **Zero-Cost List Isolation**: No `get()` or `exists()` calls appear inside any `allow list` rule; list queries on `/enquiries` enforce `resource.data.ownerUid == request.auth.uid || isAdminEmail()`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on User Profile Create**: Authenticated user `alice` attempts `setDoc('/users/bob', { uid: 'bob', ... })` -> MUST return `PERMISSION_DENIED`.
2. **Shadow Field Injection on Private PII**: User `alice` sends `{ uid: 'alice', fullName: 'Alice', email: 'a@example.com', phone: '', country: '', address: '', updatedAt: request.time, isAdmin: true }` -> MUST return `PERMISSION_DENIED` (`hasOnly` rejection).
3. **Unverified Email Write**: User with `email_verified: false` attempts to create `/users/alice` or `/enquiries/enq-1` -> MUST return `PERMISSION_DENIED`.
4. **Admin Email Spoof**: User with `token.email == 'alishershaikh223344@gmail.com'` and `token.email_verified == false` attempts to list or update `/enquiries` -> MUST return `PERMISSION_DENIED`.
5. **PII Blanket Read**: Authenticated user `mallory` calls `getDoc('/users/alice/private/info')` -> MUST return `PERMISSION_DENIED`.
6. **Self-Assigned Enquiry Status**: Client `alice` creates `/enquiries/enq-2` with `status: 'closed'` instead of `'received'` -> MUST return `PERMISSION_DENIED`.
7. **Owner Status Escalation Update**: Client `alice` updates `/enquiries/enq-1` changing `status` to `'responded'` -> MUST return `PERMISSION_DENIED`.
8. **Terminal State Violation**: Non-admin `alice` attempts to update `/enquiries/enq-closed` where existing `status == 'closed'` -> MUST return `PERMISSION_DENIED`.
9. **Client-Spoofed Timestamp**: Client submits `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> MUST return `PERMISSION_DENIED` (`createdAt == request.time`).
10. **Immutable Owner Tampering**: Client updates `/enquiries/enq-1` attempting to mutate `ownerUid` or `createdAt` -> MUST return `PERMISSION_DENIED`.
11. **Value/Type Poisoning**: Client writes `/users/alice/bag/item-1` with `qty: 999999` or `notes` > 500 chars -> MUST return `PERMISSION_DENIED`.
12. **Path Variable ID Poisoning**: Client writes `/enquiries/invalid$id!with*badchars` -> MUST return `PERMISSION_DENIED` (`isValidId` regex failure).
