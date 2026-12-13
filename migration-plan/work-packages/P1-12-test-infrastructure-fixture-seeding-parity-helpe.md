# P1-12 · Test infrastructure, fixture seeding & parity helpers

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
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

- [x] Vitest projects: `unit` (no DB) and `integration` (MongoMemoryReplSet, one DB per worker).
- [x] Legacy row mapping core in `src/server/db/legacy-import/` (SQLite row -> Mongo document: id -> `_id`, value typing, counters from `sqlite_sequence`), reused by the production importer (P7-01).
- [x] `seedFixture(name)` that loads `oracle/fixtures/<name>/dump/*.json` into MongoDB (bypassing hooks, like a raw import) and sets the fake clock to the fixture instant.
- [x] `expectReadModelParity(viewName, fixture)` comparing a read model result with `oracle/fixtures/<fixture>/views/<view>.json` using the harness normalisation rules.
- [x] `sqliteOracle(fixture)` helper (better-sqlite3 on a temp copy of the fixture DB with the legacy SQL functions registered) + `expectTriggerParity(fixture, sqlStatement, repositoryCall, tablesToCompare)` for hook tests.
- [x] Contract runner glue: start Next.js (`next start` on a random port with `GROCY_FAKE_NOW`), reset MongoDB to a fixture on request from the harness (`oracle/harness` verify hook), run `oracle/scenarios/<domain>`; script `pnpm test:contract -- <domain>`.
- [x] Playwright: auth storage-state helper, fixture reset per test file.

## Out of scope

- Domain-specific tests (owned by each WP)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Sample parity test for `tasks_current` and a sample trigger parity test pass (or fail meaningfully while stubs are unimplemented - mark them `todo`).
- [x] `pnpm test:contract -- _examples` passes once P3-01 implements system info (until then documented as expected failure).

## Handoff notes

**What exists** (`web/tests/helpers/`, import from `"tests/helpers"` relative path or `../../tests/helpers`; all Vitest-only except `playwright.ts`)

| File | Public API |
|---|---|
| `fixtures.ts` | `FIXTURES`, `FixtureName`, `fixtureManifest(fx)`, `tableSnapshot(fx, table)`, `viewSnapshot(fx, view)`, `fixturePath`, `DROPPED_TABLES`, `DROPPED_VIEWS` |
| `seed.ts` | `seedFixture(fx, database, { storage?, dataPath?, fakeNow? })` → `{ database, now, dataPath, context(opts?), cleanup() }`; `setupFixtureDatabase(fx)` (beforeAll seed, afterAll drop; `.context()`, `.reseed()`, `.seeded`); `fixtureUserSettings(fx)`; `SEEDED_TABLES` |
| `parity.ts` | `expectReadModelParity(view, fx, { ordered?, context?, model? })`; `expectTriggerParity(fx, sql \| sql[] \| (oracle) => void, (repo, ctx) => …, tables, { ignoreColumns?, context? })` → `{ legacyError, error, tables }`; `sharedFixture(fx)` |
| `sqlite-oracle.ts` | `sqliteOracle(fx)` → `{ db, exec, all, table, sequences, close }` (temp copy of grocy.db, legacy SQL functions); `fixtureSequences(fx)` |
| `compare.ts` | `diffRows`, `formatRowDiff`, `valuesEqual` (harness rule 1) |
| `playwright.ts` | `useFixture(test, fx)` (reset DB once per spec), `resetFixture(fx)`, `useLogin(test, "admin")` (storage state via the login form: Username/Password/OK), `FIXTURE_LOGINS` |
| `vitest/*` | `global-setup.ts` (one MongoMemoryReplSet per run, or `GROCY_TEST_MONGODB_URI`), `integration-setup.ts`, `jest-dom.ts` (component project) |
| `cli/seed-fixture.ts` | `node --conditions=react-server --import tsx tests/helpers/cli/seed-fixture.ts <fx>` seeds `GROCY_MONGODB_URI` (+ storage into `GROCY_DATAPATH`) |

`web/src/server/db/legacy-import/index.ts`: `storedRows(snapshot)` ('' restored), `legacyRowToDocument`, `importLegacyTables(db, tables, { sequences, clearOthers })`, `isLegacyTable`.

**Config**: `vitest.config.ts` integration project has the globalSetup; unit/integration also pick up `tests/helpers/**`. `playwright.config.ts` starts the server with `GROCY_FAKE_NOW=2026-01-15 12:00:00` (fixture instant).

**Seeding rules**: stored values ('' kept), no hooks/validators, counters from `sqlite_sequence`; tables of dropped features emptied, `migrations` skipped; indexes kept. Context = user 1 (admin, ADMIN), clock at the fixture instant, user settings = fixture rows over `DEFAULT_USER_SETTINGS`. `seedFixture` sets `process.env.GROCY_FAKE_NOW`.

**Decision**: `p1-12-test-infrastructure` (all rules above, timestamp masking, samples).

**Deviations**: contract runner and `pnpm test:contract` dropped by ADR-011 (stub `tests/contract/runner/index.ts`). The `tasks_current` sample is replaced by `quantity_units_resolved` (tasks dropped). Samples on the registered read model/hook are `it.todo` while they are stubs; helper self-tests (`tests/helpers/__tests__/helpers.int.test.ts`) prove the helpers with a hand-written model. Login helper untested until P5-01 builds the login page.

**Tips for dependants**
- **Read models**: `it("edge", () => expectReadModelParity("stock_current", "edge"))` for empty/demo/edge. Never write in those tests (DB shared per worker).
- **Hooks**: `await expectTriggerParity("edge", "DELETE FROM products WHERE id = 3", (repo) => repo.delete("products", { id: 3 }), ["products", "stock"])`. `repo.delete/update` take a filter object, not an id. Values compare raw (`''` ≠ null). Columns that SQLite fills with the real date beyond the two row timestamps: `ignoreColumns`.
- **Services/API tests**: `const fx = setupFixtureDatabase("edge")`, then `fx.context()`; `fx.reseed()` after writes.
- **E2E**: `useFixture(test, "edge"); useLogin(test);` at the top of a spec.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-5365 · Vitest globalSetup + jest-dom, legacy-import core, seedFixture/setupFixtureDatabase, expectReadModelParity, sqliteOracle + expectTriggerParity, Playwright fixture reset and login helpers; contract runner dropped (ADR-011)
