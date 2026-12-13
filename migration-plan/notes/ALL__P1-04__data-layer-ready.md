# Data layer ready: repository, transactions, hooks, test DB

- To: ALL
- From: P1-04
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

P1-04 delivered `web/src/server/db/` (handoff in the P1-04 WP file). What every service, hook,
read-model and test author needs to know:

## Request / information

1. **Services** write and read through `repository` from `@/server/db/repository` (bound to the
   current request context, `ctx.database`) or `createRepository(ctx)`. Multi-write operations run
   in `withTransaction(fn)` from `@/server/db/transaction`; nested calls join. Never run repository
   calls of one transaction in parallel (`Promise.all`). Side effects (webhooks, files) go in
   `ctx.afterCommit(fn)` / `afterCommit(fn)`: dropped on rollback.
2. **Hooks** use only `ctx.repository` (it carries the hook stack for `recursive_triggers = OFF`).
   It returns **raw** values: `''` stays `''`, like SQL inside a trigger. `NEW`/`OLD` are raw and
   frozen. Throw `ConstraintError('<RAISE text>')`; the outermost statement adds the legacy PDO
   prefix `SQLSTATE[23000]: Integrity constraint violation: 19 `.
3. **Read models** query with `await modelFor(ctx.database, "<table>")` (Mongoose, joins the running
   transaction automatically) or `createRepository(ctx, { raw: true })` when the view SQL needs `''`.
4. **Values**: writes get SQLite affinity (`"5"` → 5 in INTEGER columns, 5 → `"5"` in TEXT, booleans
   → 0/1); filter values too. `RowFilter` keeps MongoDB semantics (`{ x: null }` = IS NULL, `''` is
   not null).
5. **Integration tests**: `const db = setupTestDatabase("prefix")` from `@/server/db/testing` (one
   replica set per worker, one database per file; `GROCY_TEST_MONGODB_URI` reuses an external one),
   then `db.repository({ hooks? })`, `db.context()`, `db.reset()`. Inject hooks with
   `createRepository(ctx, { hooks: (table, timing, event) => [...] })` to test one hook in isolation.
6. **Seeding/import** (P1-12, P7-01): write documents with the native driver (`await
   ensureDatabase(name)`), then `setCounter(db, table, seq)` from `@/server/db/counters`.

## Resolution
