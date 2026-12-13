# P2-21 · System info, changelog & fresh-install bootstrap (+ system API, merged P3-01)

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P6-01](P6-01-client-runtime-behaviours-web-manifest.md), [P8-04a](P8-04a-security-smoke-review-base.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Everything a fresh install needs and the system endpoints' data.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Fresh-install bootstrap only (no upgrade from a legacy database). No demo data.
- Merged scope: P3-01, reduced to `/api/system/info`, `/api/system/time`, `/api/system/db-changed-time`, `/api/system/config`, with integration tests. Dropped: `/api/openapi/specification`, `/api/system/localization-strings`, `/api/system/log-missing-localization`.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/system/**`

Merged from [P3-01](P3-01-api-system-openapi.md) (ADR-011):

- `web/src/app/api/openapi/specification/route.ts`
- `web/src/app/api/system/config/route.ts`
- `web/src/app/api/system/db-changed-time/route.ts`
- `web/src/app/api/system/info/route.ts`
- `web/src/app/api/system/localization-strings/route.ts`
- `web/src/app/api/system/log-missing-localization/route.ts`
- `web/src/app/api/system/time/route.ts`
- `web/src/instrumentation.ts` (adopted from nobody: Server start hook for the fresh-install bootstrap and 8888 always-run check (P2-21 task); P1-04 left it unowned)

## Read first

- [P3-01](P3-01-api-system-openapi.md) Goal and Tasks (merged scope)
- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-21
- `services/ApplicationService.php`
- `controllers/SystemController.php`
- `controllers/Api/SystemApiController.php`
- `migrations/0027.php`
- `migrations/0031.php`
- `migrations/0063.php`
- `migrations/8888.php`
- `version.json`
- `changelog/*.md`

## Tasks

- [ ] Bootstrap (idempotent, runs at startup on an empty database): seed rows identical to the `empty` fixture (admin/admin with argon2id, default QUs/locations/product groups localized with `DEFAULT_LOCALE`, default shopping list name, permission hierarchy, internal meal plan section -1, admin permissions, ...).
- [ ] Always-run checks (port of 8888.php: location id 1 when location tracking is disabled).
- [ ] System info (version from `version.json`, runtime info replacing PHP/SQLite versions with Node/MongoDB versions - document the field mapping), system time with offset, changelog parsing for the About page, exposed config subset for `/api/system/config`.

## Out of scope

- Demo data (P6-03)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] A fresh database after bootstrap equals `oracle/fixtures/empty/dump` (ignoring timestamps and password hash salts).

## Notes & pitfalls

- `/api/system/info` field names must stay; values for PHP/SQLite versions become the new runtime equivalents (ADR-003 lists this as an accepted difference).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
