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
- `web/src/app/api/system/config/route.int.test.ts` (adopted from nobody: Route integration tests next to the owned route files (conventions: route.int.test.ts per API route))
- `web/src/app/api/system/db-changed-time/route.int.test.ts` (adopted from nobody: Route integration tests next to the owned route files (conventions: route.int.test.ts per API route))
- `web/src/app/api/system/info/route.int.test.ts` (adopted from nobody: Route integration tests next to the owned route files (conventions: route.int.test.ts per API route))
- `web/src/app/api/system/time/route.int.test.ts` (adopted from nobody: Route integration tests next to the owned route files (conventions: route.int.test.ts per API route))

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

- [ ] Bootstrap (idempotent, runs at startup on an empty database): seed rows identical to the `empty` fixture (admin/admin with argon2id, default QUs/locations/product groups localized with `DEFAULT_LOCALE`, default shopping list name, permission hierarchy, internal meal plan section -1, admin permissions, ...). _(not applicable: ADR-011)_
- [x] Always-run checks (port of 8888.php: location id 1 when location tracking is disabled).
- [x] System info (version from `version.json`, runtime info replacing PHP/SQLite versions with Node/MongoDB versions - document the field mapping), system time with offset, changelog parsing for the About page, exposed config subset for `/api/system/config`.

## Out of scope

- Demo data (P6-03)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] A fresh database after bootstrap equals `oracle/fixtures/empty/dump` (ignoring timestamps and password hash salts).

## Notes & pitfalls

- `/api/system/info` field names must stay; values for PHP/SQLite versions become the new runtime equivalents (ADR-003 lists this as an accepted difference).

## Handoff notes

**What exists** (`web/src/server/services/system/`, barrel `@/server/services/system`)
- `bootstrap.ts`: `bootstrapDatabase(ctx)` → `{ seeded, defaultLocationCreated }` (fresh DB → rows of the `empty` fixture with its ids and counters; `_meta` marker `bootstrap`; non-empty DBs never seeded), `ensureDefaultLocation(ctx)` (8888.php), `bootstrapRows(now)`, `PERMISSION_HIERARCHY`, `BOOTSTRAP_SEQUENCES`, `BOOTSTRAP_TABLES`.
- `startup.ts`: `startApp()` (startDatabase + bootstrap, logs and swallows errors). Called from `web/src/instrumentation.ts` `register()` (adopted; Node runtime only, not during `next build`).
- `info.ts`: `getInstalledVersion()` (version.json, cached), `getChangelog(dir?)` + `parseChangelogFileName` (About page: `{ changelog_items: [{version, release_date, body, release_number}], newest_release_number }`, newest first), `getSystemInfo(ctx, userAgent)`, `getSystemTime(ctx, offset)`, `parseTimeOffset(raw)`, `appRootPath()` (`GROCY_APP_ROOT` or cwd/..), `LEGACY_DB_VERSION` = 261.
- `config.ts`: `getExposedConfig(ctx)`, `HIDDEN_CONFIG_SETTINGS`.
- Routes: `GET /api/system/{info,time,db-changed-time,config}` with `route.int.test.ts` each (auth resolver mocked via `vi.mock("@/server/api/context")`). `/api/openapi/specification`, `/api/system/localization-strings`, `/api/system/log-missing-localization` stay stubs marked `// Dropped by ADR-011`.

**Tests**: `bootstrap.int.test.ts` compares every non-dropped table and counter with the `empty` fixture (ignoring row_created_timestamp and password; admin/admin verified), idempotence, existing-data guard, 8888 rule. `info.test.ts` unit tests.

**Decisions**: `p2-21-system-info-mapping` (php_version = Node, sqlite_version = MongoDB, db_version 261, time_local_sqlite3 = time_local, config exposure), `p2-21-fresh-install-bootstrap` (instrumentation hook, native seeding, `_meta` marker). Adopted `web/src/instrumentation.ts`.

**Tips for dependants**
- About page (P6-*): `await getChangelog()` and `getInstalledVersion()`; body is raw Markdown.
- P7-03 Docker: ship `version.json` and `changelog/` next to `web/` or set `GROCY_APP_ROOT`; the server needs MongoDB at start for the bootstrap (errors are logged, not fatal).
- P6-03 demo data: run after `bootstrapDatabase`; it only seeds a fresh DB.
- Route tests pattern: `vi.mock("@/server/api/context", () => ({ resolveApiRequestContext: () => Promise.resolve(ctx) }))`, then `route.GET(request, { params: Promise.resolve({}) })`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-267a · Fresh-install bootstrap (empty-fixture parity, 8888 rule, instrumentation hook), system info/time/config/changelog services, 4 system API routes; 3 dropped routes marked
- 2026-12-13 · agent-267a · Fresh-install bootstrap (empty-fixture parity, 8888 rule, instrumentation hook), system info/time/config/changelog services, 4 system API routes; 3 dropped routes marked
