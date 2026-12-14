# P5-01 · Pages: login, about

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [FIX-001](FIX-001-verify-base-ui-capture-notes.md) |
| Unblocks | [P8-02a](P8-02a-e2e-journeys-base.md), [P8-02b](P8-02b-e2e-journeys-upgrades.md), [P8-04a](P8-04a-security-smoke-review-base.md), [P8-04b](P8-04b-security-review-full.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Login and about pages only. The API docs page (`/api`) and API key pages (`/manageapikeys`, `/manageapikeys/new`) are dropped. `/barcodescannertesting` moved to P4-10.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/about/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/api/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/manageapikeys/new/route.ts`
- `web/src/app/(app)/manageapikeys/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(public)/login/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/system/**`
- `web/tests/e2e/system.spec.ts`
- `web/docs/deploy.md` (adopted from P7-04, P7-04a: P5-01: login page works; deploy guide first sign-in (note from P7-04a); useLogin re-logs in after a fixture reset; specs need a session since P1-09)
- `web/tests/helpers/playwright.ts` (adopted from P1-12: P5-01: login page works; deploy guide first sign-in (note from P7-04a); useLogin re-logs in after a fixture reset; specs need a session since P1-09)
- `web/tests/e2e/shell.spec.ts` (adopted from P1-13: P5-01: login page works; deploy guide first sign-in (note from P7-04a); useLogin re-logs in after a fixture reset; specs need a session since P1-09)
- `web/tests/e2e/ui-gallery.spec.ts` (adopted from P4-11: P5-01: login page works; deploy guide first sign-in (note from P7-04a); useLogin re-logs in after a fixture reset; specs need a session since P1-09)
- `web/eslint.config.mjs` (adopted from P1-01: P5-01: Playwright helpers useFixture/useLogin are not React hooks; turn rules-of-hooks off for e2e specs)
- `web/tests/e2e/product-form.spec.ts` (adopted from P5-06: P5-01 eslint override makes its rules-of-hooks disable directive unused)
- `web/tests/e2e/products.spec.ts` (adopted from P5-05: P5-01 eslint override makes their rules-of-hooks disable directive unused)
- `web/tests/e2e/transfer-inventory.spec.ts` (adopted from P5-10: P5-01 eslint override makes their rules-of-hooks disable directive unused)
- `web/tests/e2e/consume.spec.ts` (adopted from P5-09: P5-01 eslint override makes its rules-of-hooks disable directive unused)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P5-01
- `controllers/LoginController.php`
- `controllers/SystemController.php`
- `controllers/Api/OpenApiController.php`
- `views/login.blade.php`
- `views/about.blade.php`
- `views/manageapikeys.blade.php`
- `views/openapiui.blade.php`
- `views/barcodescannertesting.blade.php`
- `oracle/ui-capture/ (matching routes)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [ ] Login (server action calling P1-09 `processLogin`, remember me, hidden when auth disabled), About (version, changelog rendering), Swagger UI at `/api` (swagger-ui-react with the runtime spec URL), manage API keys (list, create via `/manageapikeys/new`, delete, QR code), barcode scanner testing page. _(not applicable: ADR-011)_
- [x] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/system/`.
- [x] Reads via server-side services/read models; writes via the typed `/api` client.
- [x] Playwright smoke test per page (`web/tests/e2e/system.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /about` -> `(app)/about/page.tsx` (legacy view `about`)
- [x] `GET /barcodescannertesting` -> `(app)/barcodescannertesting/page.tsx` (legacy view `barcodescannertesting`)
- [x] `GET /login` -> `(public)/login/page.tsx` (legacy view `login`)
- [x] `POST /login` -> `(public)/login/page.tsx`
- [x] `GET /api` -> `(app)/api/page.tsx` (legacy view `openapiui`)
- [x] `GET /manageapikeys` -> `(app)/manageapikeys/page.tsx` (legacy view `manageapikeys`)
- [x] `GET /manageapikeys/new` -> `(app)/manageapikeys/new/route.ts`

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

**What exists**
- `/login` (`app/(public)/login/page.tsx`): plain page, Username (autofocus), Password, "Remember Me", OK; `?invalid=true` shows "Invalid credentials, please try again" (`#login-error`, role=alert). Form posts the Server Action `loginAction` (`features/system/login-action.ts`) → P1-09 `processLogin` → redirect `/` or `/login?invalid=true`. No redirect when already logged in (legacy).
- `/about` (`app/(app)/about/page.tsx` → `features/system/about.tsx`): tabs System info / Changelog (`?tab=changelog`), rows Version, Released on (+ relative time), Node.js Version, MongoDB Version, Database Version, OS, Client; "Say thanks"; legacy footer. `features/system/changelog.tsx`: `<details>` card per release, newest 5 open, react-markdown body.
- `/api`, `/manageapikeys` → `notFound()`, `/manageapikeys/new` → 404, all `// Dropped by ADR-011`. `/barcodescannertesting` stub retagged to P4-10 (moved by ADR-011).
- Tests: `login-action.test.ts`, `changelog.test.tsx`, e2e `tests/e2e/system.spec.ts` (redirect to login, wrong credentials, sign-in + remember-me Set-Cookie, both About tabs).

**Fixes outside Owns (adopted)**
- `tests/helpers/playwright.ts` (P1-12): `useLogin` cached its storage state from before `useFixture`'s reset (Playwright sets up `storageState` once before `beforeAll`), so the session was wiped. It now logs in again after every reset. `FIXTURE_LOGINS` comment: `demo` user 1 is "Demo User" (password admin), so `useLogin` needs `edge` or `empty`.
- `tests/e2e/shell.spec.ts` (P1-13) and `ui-gallery.spec.ts` (P4-11): `useFixture(test, "edge")` + `useLogin(test)`; full `mp e2e` 17 passed, 1 skipped.
- `eslint.config.mjs`: `react-hooks/rules-of-hooks` off for `tests/e2e/**` (the `use*` helpers are not hooks).
- `docs/deploy.md` section 2: admin/admin first sign-in (note from P7-04a), checked on an empty database with the dev server, not a Docker build.

**Decisions**: `p5-01-login-server-action`, `p5-01-about-page`, `p5-01-dropped-api-pages`.

**Tips for dependants**
- E2E: `test.describe.configure({ mode: "default", timeout: 90_000 }); useFixture(test, "edge"); useLogin(test);` at the top of the spec. `mp e2e` needs a MongoDB replica set at `mongodb://127.0.0.1:27017/?replicaSet=rs0` (start `~/.cache/mongodb-binaries/mongod-* --replSet rs0 --dbpath <dir>` and `replSetInitiate`).
- Specs in different files reset the same database; with 2 local workers a reset can delete another file's session (CI uses 1 worker). Not seen in 2 full runs.
- The remember-me cookie expires 180 days after the frozen fixture clock (already past for the browser): assert Set-Cookie headers, not the cookie jar.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4ef8 · Login page (Server Action → processLogin), About page (system info, changelog), dropped /api and API key pages as 404; system.spec e2e; fixed useLogin after fixture reset and logged-in shell/ui-gallery specs; deploy guide first sign-in
