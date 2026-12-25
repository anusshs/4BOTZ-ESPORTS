# 4B ESPORTS – Security Specification

## 1. Data Invariants

1. **Single Verified Admin Authority**: Only an authenticated user with `request.auth.token.email == 'anusshs5@gmail.com'` and `request.auth.token.email_verified == true` (or a UID explicitly registered under `/admins/{uid}` by that bootstrapped admin) can create, update, publish, unpublish, or delete platform content.
2. **Public Read-Only Boundary**: Unauthenticated visitors and non-admin authenticated users have strictly read-only access to **published** content only (`resource.data.published == true`). No public registration or role self-assignment is allowed.
3. **Room Credential Isolation**: Documents in `/roomDetails/{roomId}` are strictly hidden from public `get` and `list` queries unless `resource.data.published == true && resource.data.archived == false`.
4. **PII Isolation**: `/users/{uid}` documents are readable only by the owning user or the verified admin. No blanket `isSignedIn()` reads exist.
5. **Immutable Identity & Server Timestamps**: `ownerId` and `createdAt` cannot be modified after creation. Writes must provide `serverTimestamp()` matching `request.time`.
6. **Strict Schema & Bounds**: Every string, array, number, and enum field is strictly checked against `firebase-blueprint.json` limits on both `create` and `update`. Unknown shadow fields are rejected via `hasOnly()`.
7. **Storage Upload Guard**: Only the verified admin can upload or delete images in Firebase Storage. Uploads are restricted to `image/jpeg`, `image/jpg`, `image/png`, `image/webp` and `<= 5 MB`.

## 2. Adversarial "Dirty Dozen" Test Payloads

1. **Unauthenticated Match Create**: `POST /matches/m1` with `auth: null` -> Expected `PERMISSION_DENIED`.
2. **Non-Admin Match Delete**: `DELETE /matches/m1` with `auth: { uid: 'u2', email: 'player@example.com', email_verified: true }` -> Expected `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: `POST /matches/m1` with `auth: { uid: 'u3', email: 'anusshs5@gmail.com', email_verified: false }` -> Expected `PERMISSION_DENIED`.
4. **Privilege Escalation on Users Create**: `POST /users/u2` with `role: 'admin'` by non-admin -> Expected `PERMISSION_DENIED`.
5. **Admin Registry Poisoning**: `POST /admins/u2` by non-bootstrapped user -> Expected `PERMISSION_DENIED`.
6. **Unpublished Room Credential Scrape**: `GET /roomDetails/r_secret` where `published: false` by anonymous visitor -> Expected `PERMISSION_DENIED`.
7. **Archived Room List Leak**: `LIST /roomDetails` without `where('published', '==', true)` and `where('archived', '==', false)` by public user -> Expected `PERMISSION_DENIED`.
8. **Shadow Field Injection**: `PATCH /matches/m1` by admin including unknown key `isSuperFeatured: true` -> Expected `PERMISSION_DENIED`.
9. **Value Type Poisoning**: `PATCH /matches/m1` with `status: 'Hacked'` or `title` exceeding 120 chars -> Expected `PERMISSION_DENIED`.
10. **ID Poisoning**: `GET /matches/` + `'a'.repeat(200)` -> Expected `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: `POST /announcements/a1` with hardcoded `createdAt: '2020-01-01'` instead of `request.time` -> Expected `PERMISSION_DENIED`.
12. **PII Cross-User Read**: `GET /users/u_other` by authenticated user `u2` -> Expected `PERMISSION_DENIED`.

## 3. Verification Matrix

All rules are statically audited with `@firebase/eslint-plugin-security-rules` and mirror exact payload checks enforced in `src/utils/validation.ts` (tested with `node:test`).
