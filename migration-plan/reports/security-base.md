# Security smoke review: base version (P8-04a)

**Verdict: yellow.** Authentication and permission checks cover every API operation and every page, at least at legacy level, and are now guarded by automated tests. One high finding (same-site CSRF on body-less API writes, legacy has it too) is handed to [FIX-006](../work-packages/FIX-006-csrf-guard-unsafe-api-methods.md) (release base). Medium findings, all at legacy level, go to [FIX-007](../work-packages/FIX-007-auth-hardening-follow-ups.md) (release C).

Date: 2026-12-14 · Agent: P8-04a (agent-6290) · Scope: smoke level for the base version (ADR-011). The full review (file serving, plugins, dependency audit) is P8-04b.

## Method

**Automated** (`web/tests/security/base/`, run by `mp check`; `vitest.config.ts` adopted to include `tests/security/**`):

| Test | What it proves |
|---|---|
| `api-permissions.int.test.ts` (132 tests, `edge` fixture) | Every `src/app/api/**/route.ts` is listed in `reference/api-endpoints.md` and built with `apiRoute()` (or a stub, dropped or fallback handler); no route declares `auth: "public"`. Each active (not stub or dropped) operation answers **401** through the real P1-09 resolver with no cookie and with a forged session cookie. Each operation with a listed permission (plus the five by-barcode bookings) answers **403** for an authenticated user without permissions and passes the check with all of them; `/api/objects` writes are checked for `products`, `locations`, `shopping_list`, `recipes`, `meal_plan`. `PUT /api/users/{id}`: USERS_EDIT for others, USERS_EDIT_SELF for yourself. Stub and dropped routes serve nothing (404/501). |
| `page-auth.test.ts` (89 tests, static) | Every page and non-API route handler calls `getPageRequestContext()`/`requirePagePermission()` itself (a layout check alone is skipped on client navigation), or is listed: public (`/`, `/login`, `/logout`, dev UI gallery), no server data (3 pages), user admin pages through their loaders (USERS_READ / USERS_CREATE / USERS_EDIT / USERS_EDIT_SELF like `UsersController`), stubs, dropped pages. The only Server Action is the login action. |
| `session-hardening.test.ts` (11 tests) | Session cookies HttpOnly + SameSite=Lax; tokens stored as SHA-256; API bodies JSON only (form, multipart, text/plain rejected); stored HTML purified (script, event handlers, `javascript:` URLs). |

Mutation check: removing `permission` from `POST /api/stock/products/{id}/copy`, or the session call from a page, makes the suite fail.

**Manual review** of `web/src/server/auth/**`, `web/src/proxy.ts`, `web/src/server/api/{route,body,sanitize}.ts`, `components/grocy/rich-text/**`, every `dangerouslySetInnerHTML`, `web/docker-compose.yml`, against legacy `middleware/Auth/*` and `controllers/Users/User.php`.

## Results

| Area | Result |
|---|---|
| API authentication | OK. All operations 401 without a valid session; dev/demo bypass only by explicit `GROCY_MODE`/`DISABLE_AUTH` (default `production`). |
| API permissions | OK. Matches the reference for every listed operation; by-barcode bookings stricter than legacy (403). |
| Page authentication | OK. `proxy.ts` only checks that a cookie exists; every data page validates the session itself. |
| Sessions | OK. 256-bit random tokens, stored hashed (legacy stored them in clear), new tokens on every login (no fixation), logout deletes the tokens. Passwords argon2id. Remember-me lasts 180 days and is never rotated (legacy, L2). |
| Cookie flags | HttpOnly, SameSite=Lax, Path=/ like legacy. No `Secure` flag (legacy neither) → M3. |
| CSRF | Cross-site: blocked (SameSite=Lax; JSON-only bodies; DELETE/PUT need a CORS preflight that the API never grants). Same-site: **open for body-less POSTs** → H1. Login Server Action: Next.js Origin/Host check. |
| XSS | OK. All writes purified (HTMLPurifier port); display re-sanitised in the browser (`sanitizeRichText`: URL schemes, sandboxed iframes, `rel=noopener`). Other `dangerouslySetInnerHTML`: night-mode init script escapes `<`; `data/custom_css.html`/`custom_js.html` are admin files (legacy feature). |
| Reverse-proxy auth | Header trusted from any client (legacy same); compose publishes the app port on all interfaces → M2. |
| Brute force | No login throttling (legacy same) → M1. |
| MongoDB | No auth, but not published by compose (internal network only). Info. |

## Findings

| ID | Severity | Finding | Fix |
|---|---|---|---|
| H1 | High (for a home server hosting several apps on one domain) | `SameSite=Lax` does not stop requests from the same *site* (sibling subdomains, other ports of the same host). POSTs that read no body are simple requests, so a script on any such origin can, with the user's cookie: undo stock bookings/transactions, merge products (deletes one), copy products, consume/copy recipes, merge chores, undo chore executions. Legacy has the same exposure. | [FIX-006](../work-packages/FIX-006-csrf-guard-unsafe-api-methods.md): reject unsafe methods with `Sec-Fetch-Site: cross-site/same-site` or a foreign `Origin` in `apiRoute()`. |
| M1 | Medium | No throttling of failed logins (legacy same). | [FIX-007](../work-packages/FIX-007-auth-hardening-follow-ups.md) |
| M2 | Medium (only with `ReverseProxyAuthMiddleware`) | The username header is trusted from any peer; with the compose default (`8080:8080` on all interfaces) anyone on the LAN can bypass the proxy and log in as any user, including admin (legacy same). | FIX-007: trusted-proxy CIDR setting + deploy docs (bind to 127.0.0.1). |
| M3 | Medium | No `Secure` cookie flag over HTTPS; no `X-Frame-Options`/`frame-ancestors` (clickjacking), `X-Content-Type-Options`, `Referrer-Policy` (legacy same). | FIX-007 |
| L1 | Low | `GET /logout` can be triggered cross-site (forced logout; legacy same). | Decision in FIX-006 |
| L2 | Low | Remember-me token not rotated on use (legacy same). | Accepted |
| L3 | Low | Any user with MASTER_DATA_EDIT can delete any user's sessions via `DELETE /api/objects/sessions/{id}` (legacy same). | Accepted |

## FIX WPs

| WP | Findings | Release | Status |
|---|---|---|---|
| [FIX-006](../work-packages/FIX-006-csrf-guard-unsafe-api-methods.md) | H1, L1 | base | todo |
| [FIX-007](../work-packages/FIX-007-auth-hardening-follow-ups.md) | M1, M2, M3 | C | todo |

## Accepted differences needing human sign-off

- H1 is legacy behaviour; FIX-006 is in release `base` but GATE-BASE does not depend on it. Decide at GATE-BASE whether to go live before FIX-006 lands.
- L2, L3 kept as legacy.
