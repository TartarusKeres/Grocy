# P1-12 · Test infrastructure, fixture seeding & parity helpers

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | opus |
| Effort | medium |
| Release | base |
| Depends on | [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-05](P1-05-mongoose-models-a-master-data-stock-shopping-lis.md), [P1-06](P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md), [P0-02](P0-02-fixture-datasets-snapshots.md), [P0-03](P0-03-contract-test-harness-record-verify.md) |
| Unblocks | [P2-01](P2-01-users-user-settings-permission-administration.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-04](P2-04-products-barcodes-integrity-rules-merge-copy.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md), [P2-11](P2-11-recipes-operations.md), [P2-12](P2-12-meal-plan.md), [P2-13](P2-13-chores.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P2-18](P2-18-files-image-processing.md), [P2-19](P2-19-grocycode-barcode-images.md), [P2-19a](P2-19a-grocycode-parse-format.md), [P2-21](P2-21-system-info-changelog-fresh-install-bootstrap.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P3-06](P3-06-api-printing-external-barcode-lookup.md), [P3-08](P3-08-api-recipes.md), [P3-09](P3-09-api-chores.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Every Phase 2/3/5 WP can prove parity with a few lines of test code.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Dropped: the contract-runner glue (`web/tests/contract/runner/**` keeps its stub with the dropped marker) and any production-importer reuse of the legacy row mapping.
- Kept: Vitest projects, `seedFixture`, `expectReadModelParity`, `sqliteOracle` + `expectTriggerParity`, Playwright helpers. Parity helpers ignore tables of dropped features.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/tests/helpers/**`
- `web/tests/contract/runner/**`
- `web/src/server/db/legacy-import/**`
- `web/vitest.config.ts`
- `web/playwright.config.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-12
- `oracle/fixtures/README.md`
- `oracle/harness/README.md`
- `migration-plan/architecture/conventions.md (Testing)`

## Tasks

- [ ] Vitest projects: `unit` (no DB) and `integration` (MongoMemoryReplSet, one DB per worker).
- [ ] Legacy row mapping core in `src/server/db/legacy-import/` (SQLite row -> Mongo document: id -> `_id`, value typing, counters from `sqlite_sequence`), reused by the production importer (P7-01).
- [ ] `seedFixture(name)` that loads `oracle/fixtures/<name>/dump/*.json` into MongoDB (bypassing hooks, like a raw import) and sets the fake clock to the fixture instant.
- [ ] `expectReadModelParity(viewName, fixture)` comparing a read model result with `oracle/fixtures/<fixture>/views/<view>.json` using the harness normalisation rules.
- [ ] `sqliteOracle(fixture)` helper (better-sqlite3 on a temp copy of the fixture DB with the legacy SQL functions registered) + `expectTriggerParity(fixture, sqlStatement, repositoryCall, tablesToCompare)` for hook tests.
- [ ] Contract runner glue: start Next.js (`next start` on a random port with `GROCY_FAKE_NOW`), reset MongoDB to a fixture on request from the harness (`oracle/harness` verify hook), run `oracle/scenarios/<domain>`; script `pnpm test:contract -- <domain>`.
- [ ] Playwright: auth storage-state helper, fixture reset per test file.

## Out of scope

- Domain-specific tests (owned by each WP)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Sample parity test for `tasks_current` and a sample trigger parity test pass (or fail meaningfully while stubs are unimplemented - mark them `todo`).
- [ ] `pnpm test:contract -- _examples` passes once P3-01 implements system info (until then documented as expected failure).

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
