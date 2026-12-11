# P1-04 · MongoDB data layer core (connection, ids, transactions, repository, hook runner)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-04
- `services/DatabaseService.php`
- `services/DatabaseMigrationService.php`
- `migration-plan/decisions/ADR-002-mongodb-mongoose.md`
- `migration-plan/decisions/ADR-004-views-and-triggers.md`
- `migration-plan/architecture/data-model.md`

## Tasks

- [ ] Connection singleton (survives Next.js dev HMR), startup check that the server is a replica set (transactions required), database name per mode (demo/prerelease use a per-locale suffix like the legacy DB file name).
- [ ] Integer id allocation with a `_counters` collection (AUTOINCREMENT semantics: ids never reused), base schema plugin: `_id: Number`, exposed as `id`, legacy column order preserved in `toJSON`, `row_created_timestamp` default from `clock` in local `YYYY-MM-DD HH:mm:ss`.
- [ ] `withTransaction(fn)` using AsyncLocalStorage to propagate the session; nested calls join the outer transaction.
- [ ] Generic repository implementing the `Repository` contract: per-row hook execution for multi-row updates/deletes, BEFORE -> write -> AFTER ordering, INSTEAD OF support, **non-recursive trigger semantics** (a hook never re-fires itself while on the stack, other hooks do fire - SQLite `recursive_triggers=OFF`), `INSERT OR REPLACE` helper that does *not* fire delete hooks, error mapping of hook `ConstraintError` to the legacy message.
- [ ] DB-changed-time store (replaces the SQLite file mtime): bumped after every committed write, readable/settable (`SetDbChangedTime`).
- [ ] `ctx.afterCommit(fn)` for side effects that must only happen after a successful commit (webhooks, file writes); callbacks are dropped on rollback.
- [ ] Mongo-side migration runner (`db/migrations/NNNN-*.ts`, tracked in `_migrations`) + `syncIndexes` for all models at startup.
- [ ] Test utility: `MongoMemoryReplSet` lifecycle helpers used by all integration tests.

## Out of scope

- Model field definitions (P1-05/P1-06)
- Fixture seeding (P1-12)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Integration tests: rollback on hook error, nested transactions, non-recursive hook semantics, per-row hook firing, counters after delete of max id.
- [ ] Changed-time bumps exactly once per committed write transaction.

## Notes & pitfalls

- ESLint enforces that only `src/server/db/**`, `readmodels/**` and `hooks/**` import models; services use the repository.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
