# P2-21 · System info, changelog & fresh-install bootstrap

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P3-01](P3-01-api-system-openapi.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P5-01](P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), [P7-01](P7-01-sqlite-mongodb-importer.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Everything a fresh install needs and the system endpoints' data.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/system/**`

## Read first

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
