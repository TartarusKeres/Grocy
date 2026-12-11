# P5-01 · Pages: login, about, API docs, API keys, barcode scanner testing

| | |
|---|---|
| Phase | [5 – UI pages](../phases/phase-5-ui-pages.md) |
| Size | M (about one session) |
| Depends on | [P4-11](P4-11-page-templates-ux-patterns.md), [P3-01](P3-01-api-system-openapi.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P4-10](P4-10-camera-barcode-scanner.md) |
| Unblocks | [P8-02](P8-02-cross-domain-e2e-journeys.md), [P8-04](P8-04-security-review-permission-coverage.md), [P8-05](P8-05-ux-accessibility-responsive-review.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Re-implement the legacy pages listed for this WP in reference/ui-routes.md.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/app/(app)/about/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/api/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/barcodescannertesting/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(app)/manageapikeys/new/route.ts`
- `web/src/app/(app)/manageapikeys/page.tsx` (+ siblings per ui-routes rules)
- `web/src/app/(public)/login/page.tsx` (+ siblings per ui-routes rules)
- `web/src/features/system/**`
- `web/tests/e2e/system.spec.ts`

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

- [ ] Login (server action calling P1-09 `processLogin`, remember me, hidden when auth disabled), About (version, changelog rendering), Swagger UI at `/api` (swagger-ui-react with the runtime spec URL), manage API keys (list, create via `/manageapikeys/new`, delete, QR code), barcode scanner testing page.
- [ ] Replace each stub `page.tsx` (plus optional `loading.tsx`, `_components/**` in the same route folder) and keep feature code in `web/src/features/system/`.
- [ ] Reads via server-side services/read models; writes via the typed `/api` client.
- [ ] Playwright smoke test per page (`web/tests/e2e/system.spec.ts`) covering the primary action.

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [ ] `GET /about` -> `(app)/about/page.tsx` (legacy view `about`)
- [ ] `GET /barcodescannertesting` -> `(app)/barcodescannertesting/page.tsx` (legacy view `barcodescannertesting`)
- [ ] `GET /login` -> `(public)/login/page.tsx` (legacy view `login`)
- [ ] `POST /login` -> `(public)/login/page.tsx`
- [ ] `GET /api` -> `(app)/api/page.tsx` (legacy view `openapiui`)
- [ ] `GET /manageapikeys` -> `(app)/manageapikeys/page.tsx` (legacy view `manageapikeys`)
- [ ] `GET /manageapikeys/new` -> `(app)/manageapikeys/new/route.ts`

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every behaviour listed in the matching `oracle/ui-capture/<route>.md` notes exists (or is consciously dropped and documented in handoff notes).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
