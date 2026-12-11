# P3-01 · API: system & OpenAPI

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S (< half a session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md) |
| Unblocks | [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P6-01](P6-01-client-runtime-behaviours-web-manifest.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

System endpoints and serving the OpenAPI spec.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/system/**`
- `oracle/golden/system/**`
- `web/src/app/api/openapi/specification/route.ts`
- `web/src/app/api/system/config/route.ts`
- `web/src/app/api/system/db-changed-time/route.ts`
- `web/src/app/api/system/info/route.ts`
- `web/src/app/api/system/localization-strings/route.ts`
- `web/src/app/api/system/log-missing-localization/route.ts`
- `web/src/app/api/system/time/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-01
- `controllers/Api/SystemApiController.php`
- `controllers/Api/OpenApiController.php`

## Tasks

- [ ] `/api/openapi/specification` serves the spec with the runtime base URL substituted like legacy.
- [ ] `/api/system/*` incl. `log-missing-localization` and `localization-strings`.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/openapi/specification` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/system/info` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/system/time` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/system/db-changed-time` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/system/config` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/system/log-missing-localization` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/system/localization-strings` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
