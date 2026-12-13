# P1-04 · MongoDB data layer core (connection, ids, transactions, repository, hook runner)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md) |
| Unblocks | [P1-05](P1-05-mongoose-models-a-master-data-stock-shopping-lis.md), [P1-06](P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P7-03](P7-03-docker-compose-backups-upgrades.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The single write path and transaction model every domain relies on, with SQLite-compatible semantics.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/db/*.ts (all files directly in db/, not subfolders except below)`
- `web/src/server/db/migrations/**`
- `web/src/server/db/__tests__/**`
- `web/src/server/db/changed-time.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/columns.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/connection.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/context.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/counters.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/errors.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/filters.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/migrate.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/model-for.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/repository.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/schema.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/startup.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/testing.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/transaction.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)
- `web/src/server/db/unique-constraints.ts` (adopted from nobody: Owns glob 'web/src/server/db/*.ts (all files directly in db/, ...)' carries prose, so the ownership check does not match the files the WP was meant to own)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-04
- `services/DatabaseService.php`
- `services/DatabaseMigrationService.php`
- `migration-plan/decisions/ADR-002-mongodb-mongoose.md`
- `migration-plan/decisions/ADR-004-views-and-triggers.md`
- `migration-plan/architecture/data-model.md`

## Tasks

- [ ] Connection singleton (survives Next.js dev HMR), startup check that the server is a replica set (transactions required), database name per mode (demo/prerelease use a per-locale suffix like the legacy DB file name). _(not applicable: ADR-011)_
- [x] Integer id allocation with a `_counters` collection (AUTOINCREMENT semantics: ids never reused), base schema plugin: `_id: Number`, exposed as `id`, legacy column order preserved in `toJSON`, `row_created_timestamp` default from `clock` in local `YYYY-MM-DD HH:mm:ss`.
- [x] `withTransaction(fn)` using AsyncLocalStorage to propagate the session; nested calls join the outer transaction.
- [x] Generic repository implementing the `Repository` contract: per-row hook execution for multi-row updates/deletes, BEFORE -> write -> AFTER ordering, INSTEAD OF support, **non-recursive trigger semantics** (a hook never re-fires itself while on the stack, other hooks do fire - SQLite `recursive_triggers=OFF`), `INSERT OR REPLACE` helper that does *not* fire delete hooks, error mapping of hook `ConstraintError` to the legacy message.
- [x] DB-changed-time store (replaces the SQLite file mtime): bumped after every committed write, readable/settable (`SetDbChangedTime`).
- [x] `ctx.afterCommit(fn)` for side effects that must only happen after a successful commit (webhooks, file writes); callbacks are dropped on rollback.
- [x] Mongo-side migration runner (`db/migrations/NNNN-*.ts`, tracked in `_migrations`) + `syncIndexes` for all models at startup.
- [x] Test utility: `MongoMemoryReplSet` lifecycle helpers used by all integration tests.

## Out of scope

- Model field definitions (P1-05/P1-06)
- Fixture seeding (P1-12)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Integration tests: rollback on hook error, nested transactions, non-recursive hook semantics, per-row hook firing, counters after delete of max id.
- [x] Changed-time bumps exactly once per committed write transaction.

## Notes & pitfalls

- ESLint enforces that only `src/server/db/**`, `readmodels/**` and `hooks/**` import models; services use the repository.

## Handoff notes

**What exists** (`web/src/server/db/`, all `server-only`):

| File | Public API |
|---|---|
| `connection.ts` | `connectDatabase(uri?)` (HMR-safe singleton on the Mongoose default connection, refuses a non-replica-set server: `ReplicaSetRequiredError`), `disconnectDatabase`, `getConnection`, `nativeDb(name)`, `checkMongo(uri)` (for P1-03 `checkPrerequisites`), `databaseNameFor(config, locale?)` (URI db, default `grocy`; demo/prerelease `<db>_<locale>`), `databaseNameFromUri`. |
| `startup.ts` | `ensureDatabase(name)` (once per process: connect, migrations, `syncIndexes` of non-stub models; called lazily by the repository and `modelFor`), `startDatabase(config)`, `syncModelIndexes`. |
| `transaction.ts` | `withTransaction(fn)` (ALS session, nested calls join, driver retry), `afterCommit(fn)`, `currentSession()`, `inTransaction()`. Bumps the DB-changed time once per committed write transaction. |
| `repository.ts` | `repository` (bound to the current request context or a system context), `createRepository(ctx, { hooks?, models?, raw?, hookStack? })`, `HookSource`. Full `Repository` contract incl. INSTEAD OF (`stock_next_use` via its read model) and `insertOrReplace`. |
| `columns.ts` | SQLite affinity (`affinityOf`, `applyAffinity`), `parseDefaultSql`/`defaultValue`, `documentToRow`/`rowToDocument`, `tableColumns`. |
| `schema.ts` | **For P1-05/P1-06**: `legacySchema(table, definition, options?)` and `legacyModel(table, schemaOrDefinition)` (`_id: Number`, no `__v`/`id` virtual, legacy-order `toJSON`/`toObject` with `''`→null, TABLE_SCHEMA defaults incl. clock timestamps, `required` accepts `''`). |
| `unique-constraints.ts` | `UNIQUE_CONSTRAINTS` per table (from the final SQLite schema; all BINARY). |
| `counters.ts`, `changed-time.ts` | `allocateId`, `recordId`, `getCounter`, `setCounter`; `getDbChangedTime`, `setDbChangedTime` (ports of `DatabaseService`), `bumpDbChangedTime`, `getDbChangeCount`. |
| `model-for.ts`, `context.ts`, `errors.ts`, `filters.ts` | `modelFor(database, table)`, `isStubModel`; `createSystemContext()`; `LEGACY_CONSTRAINT_PREFIX`, `toLegacyError`, `sqliteConstraintMessage`; `toMongoFilter`, `toMongoSort`. |
| `migrate.ts`, `migrations/` | `runMigrations(db, MIGRATIONS)`, `_migrations`; `0001-create-collections` (all tables, `_counters`, `_meta`). Append new `NNNN-*.ts` to `MIGRATIONS`. |
| `testing.ts` | `setupTestDatabase(prefix)` (Vitest lifecycle: MongoMemoryReplSet per worker, one DB per file, `GROCY_TEST_MONGODB_URI` override), `startTestMongo`/`stopTestMongo`, `resetDatabase`, `createDbTestContext`, `uniqueDatabaseName`. |

Tests: `__tests__/columns.test.ts` (unit), `repository.int.test.ts` (rollback on hook error, nested transactions, non-recursive hooks, per-row firing and ordering, counters after deleting the max id, changed-time once per commit, afterCommit, INSTEAD OF, CHECK via model, UNIQUE/NOT NULL), `startup.int.test.ts` (replica-set refusal, migrations, schema plugin).

**Decisions** (`mp decide`): `constraint-errors-legacy-pdo-text` (outermost statement rethrows `ConstraintError` as `SQLSTATE[23000]: Integrity constraint violation: 19 <msg>`, verified on the oracle), `hook-repository-raw-values` (hooks read `''` raw, services get null), `repository-enforces-sqlite-constraints` (affinity, NOT NULL, UNIQUE in the repository; CHECK = model validators, cast/required errors ignored), `lazy-database-startup` (no instrumentation file), `transactions-no-savepoints`.

**Deviations**: NOT NULL on UPDATE checks only changed columns; no statement-level rollback inside an explicit transaction.

**Tips for dependants**
- **P1-05/P1-06**: build models with `legacyModel(...)`/`legacySchema(...)`; unique indexes must be partial on non-null values (SQLite UNIQUE ignores NULL; see `UNIQUE_CONSTRAINTS`); CHECK validator messages = SQLite text (`CHECK constraint failed: active IN (0, 1)`, oracle-verified). Do not rely on Mongoose casting: the repository writes raw documents.
- **P1-09**: `RequestContext.database = databaseNameFor(config, locale)`, `afterCommit` = `afterCommit` from `@/server/db/transaction`.
- **P1-12**: seed with the native driver after `ensureDatabase(name)`, then `setCounter`; `setupTestDatabase` can move behind a `globalSetup` via `GROCY_TEST_MONGODB_URI`.
- **Hooks**: only `ctx.repository`; inject hooks in tests with `createRepository(ctx, { hooks })`. **Read models**: `modelFor(ctx.database, table)`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-c6e4 · MongoDB data layer core: HMR-safe connection with replica-set check, per-mode DB names, AUTOINCREMENT counters, SQLite affinity/defaults/NOT NULL/UNIQUE, withTransaction (ALS, nesting, afterCommit, changed-time bump once per commit), repository with per-row hook runner (BEFORE/AFTER/INSTEAD OF, non-recursive, REPLACE without delete hooks, legacy PDO error text), legacy schema helper, Mongo migrations + syncIndexes, MongoMemoryReplSet test helpers; 34 tests
- 2026-12-13 · agent-c6e4 · MongoDB data layer core: HMR-safe connection with replica-set check, per-mode DB names, AUTOINCREMENT counters, SQLite affinity/defaults/NOT NULL/UNIQUE, withTransaction (ALS, nesting, afterCommit, changed-time bump once per commit), repository with per-row hook runner (BEFORE/AFTER/INSTEAD OF, non-recursive, REPLACE without delete hooks, legacy PDO error text), legacy schema helper, Mongo migrations + syncIndexes, MongoMemoryReplSet test helpers; 34 tests
