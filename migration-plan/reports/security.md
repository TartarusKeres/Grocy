# Security review: full (P8-04b)

**Verdict: green for release C, provided FIX-007 lands.** Every API operation and every page is covered by automated authentication and permission tests; the review found no new high finding. One medium finding (open redirect through `returnto`, worse than legacy) was fixed in this WP. The medium findings of the base review (M1-M3 there) stay with [FIX-007](../work-packages/FIX-007-auth-hardening-follow-ups.md). The base high finding (same-site CSRF) is fixed by [FIX-006](../work-packages/FIX-006-csrf-guard-unsafe-api-methods.md), reviewed below.

Date: 2026-12-14 · Agent: P8-04b · Builds on [security-base.md](security-base.md) (P8-04a). Scope: everything merged up to P8-02b, P5-14, FIX-005 and FIX-006.

## Method

**Automated** (`web/tests/security/full/`, run by `mp check`; the base suite `web/tests/security/base/` keeps running too):

| Test | What it proves |
|---|---|
| `objects-permissions.int.test.ts` (edge) | `/api/objects` POST/PUT/DELETE for **every** exposed entity (P8-04a: five) need exactly the permission of `GenericEntityApiController`: 403 without permissions, 403 with every *other* permission, allowed with only that one. Non-editable/non-deletable entities 400 even for an admin. `users`, `sessions`, `api_keys`, `user_permissions`, `user_settings` are never served; no listable entity leaks a password hash or token. |
| `user-secrets.int.test.ts` (edge) | `GET /api/users` and `GET /api/user` never answer password hashes or tokens, even to an admin. |
| `files.int.test.ts` | Files API (P2-18/P3-11): `../`, `..\`, absolute paths, `..`, `.`, NUL in base64 names: GET 404, PUT/DELETE 400, nothing outside `<data>/storage/<group>` is read, written or deleted; unknown groups (`..`, `plugins`, `storage`) refused, so uploads can never land in the plugin folder; downscaled copies stay in the group; the download name cannot break out of `Content-Disposition`; HTML/SVG (also disguised as `.png`) served with `CSP: sandbox` and `nosniff`, other markup as `text/plain` + `nosniff`. |
| `input-types.int.test.ts` (edge) | Objects and arrays in JSON bodies (kept by the legacy body filter) are rejected by the data layer for scalar columns (no `{"$gt": ""}` stored, so it can never turn into a MongoDB operator later). |
| `return-paths.test.ts` | `safeReturnPath` rejects `//x`, `/\x`, `/<TAB>/x`, `/<LF>/x`, absolute and `javascript:` URLs; no source file uses a bare `startsWith("//")` check; every reader of `returnto` goes through the helper. |

Reused from P8-04a unchanged: route inventory vs `reference/api-endpoints.md`, 401 for every active operation through the real resolver, 403 for every listed permission, page authentication, session/cookie hardening. They pass on the current branch, so the routes and pages added since P8-04a (P5-14 recipe form pages, FIX-006) are covered.

**Manual review**: files service and route (`server/services/files/**`, `app/api/files/**`), barcode lookup plugin loader and picture download (`server/plugins/barcode-lookup/**`, `server/services/barcode-lookup/**`), `/api/objects` exposure and query parsing, data-layer filters (`server/db/filters.ts`, `columns.ts`), body parser and sanitizer, every `dangerouslySetInnerHTML`, every `returnto`/redirect, FIX-006's `server/api/csrf.ts`.

**Dependency audit**: `mp pnpm audit` (all dependencies, and `--prod`): no known vulnerabilities (2026-12-14).

## Results

| Area | Result |
|---|---|
| API permissions | OK. Every route and every `/api/objects` entity × action match legacy; no permission can stand in for another. |
| Page permissions | OK at legacy level. Legacy UI controllers check permissions only for user admin (kept, P8-04a); other pages show data to any signed-in user and rely on the API for writes, like legacy. |
| CSRF (FIX-006) | OK. Unsafe methods with `Sec-Fetch-Site: cross-site/same-site` or a foreign `Origin` get 403 before authentication; header-less clients pass. `X-Forwarded-Host` trust is safe (a foreign page cannot set it without a preflight). |
| File upload/serve | OK. Names checked twice (legacy `IsValidFileName`, then the resolved folder); groups whitelisted; never overwrites on upload; active content sandboxed (better than legacy). No permission on the files API, any signed-in user may upload/delete (legacy same, L1). |
| Plugin loading | OK. The plugin name comes only from server config (`STOCK_BARCODE_LOOKUP_PLUGIN`), must match `[A-Za-z0-9_-]+`, and loads `<data>/plugins/<name>.mjs`; the files API cannot write there. Running a user plugin is running admin-installed code by design (legacy loaded PHP the same way). |
| External lookup picture | Downloads the URL the plugin returns (OpenFoodFacts: its `image_url`), follows redirects, no size limit; file name checked, stays in `productpictures` (L2, legacy same). |
| NoSQL injection | OK. Query fields match `[A-Za-z_][A-Za-z0-9_]+`; table listings filter in memory; filters accept only comparison operators; non-scalar body values are rejected on write; booking ids go through `is_numeric` ports. |
| XSS | OK, unchanged since P8-04a (purified writes, sanitised rich text, no new `dangerouslySetInnerHTML`; React 19 blocks `javascript:` URLs). |
| Open redirect | **Was open** (M1 below), fixed. |
| Secrets in responses | OK. No password hashes or tokens in any API answer tested. |
| Dependencies | OK. No known vulnerabilities. |
| LDAP injection | Not applicable (LDAP dropped by ADR-011). |

## Findings

| ID | Severity | Finding | Fix |
|---|---|---|---|
| M1 | Medium | `returnto` was checked with prefix tests (`/` but not `//`). Browsers resolve `/\evil.example` and `/<TAB>/evil.example` to `//evil.example`, so a crafted link to `/stockentry/{id}`, `/purchase`, `/product/{id}` or `/productbarcodes/{id}` sent the user to another site after Save/Cancel. Legacy prefixed the target with its base URL and was not affected. | **Fixed here**: `safeReturnPath` (`web/src/lib/return-path.ts`) used by all readers; decision `p8-04b-return-path`; guarded by `return-paths.test.ts`. |
| L1 | Low | Files API has no permission: any signed-in user can upload or delete any file in the five groups, and uploads have no size limit (disk fill). Legacy same. | Accepted (legacy). Candidate for FIX-007 if a body size limit is added there. |
| L2 | Low | External lookup downloads the plugin's image URL without size limit and follows redirects (server-side request to a URL chosen by OpenFoodFacts data). Needs MASTER_DATA_EDIT. Legacy same. | Accepted (legacy). |
| L3 | Low | Files are served with `Cache-Control: max-age=2592000` without `private`; a shared cache in front of Grocy could keep them. Legacy same. | Accepted; add `private` with FIX-007's security headers if wanted. |
| Base M1-M3, L1-L3 | see [security-base.md](security-base.md) | Login throttling, reverse-proxy header trust, Secure flag/security headers. | FIX-007 (release C), unchanged. |

## FIX WPs

| WP | Findings | Release | Status |
|---|---|---|---|
| [FIX-006](../work-packages/FIX-006-csrf-guard-unsafe-api-methods.md) | base H1, L1 | base | done, reviewed OK |
| [FIX-007](../work-packages/FIX-007-auth-hardening-follow-ups.md) | base M1-M3 (+ L1/L3 here optionally) | C | todo |

No new FIX WP: the only new medium finding is fixed in this WP.

## Accepted differences needing human sign-off

- L1-L3 kept as legacy.
- Adopted files for the M1 fix: `features/products/query.ts`, `features/product-form/values.ts`, `features/stock-overview/server/loaders.ts`, `features/purchase/server/load.ts`, `app/(app)/product/[productId]/page.tsx`, new `lib/return-path.ts`.
