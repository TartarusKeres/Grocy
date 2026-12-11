# ADR-004: SQL views become read models, SQL triggers become hooks

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P1-02, P1-04, P1-12, all of Phase 2

## Context

The legacy app keeps a large part of its business logic in SQLite: 45 views and 58 triggers, listed in [db-views.md](../reference/db-views.md) and [db-triggers.md](../reference/db-triggers.md). MongoDB has no equivalent of SQL views with joins and recursive CTEs, and its change streams are not a transactional trigger mechanism.

## Decision

### Read models: one file per view

`web/src/server/readmodels/<view>.ts` implements the `ReadModel` contract:

- `name` and `columns` give the legacy view name and column order;
- `query(ctx, { where?, order?, limit?, offset? })` returns rows.

The implementation is either an aggregation pipeline, where the logic is relational and non-recursive, or TypeScript over fetched documents, where it is recursive, graph-like or complex (for example `quantity_unit_conversions_resolved` or `recipes_nestings_resolved`).

Views exposed through `/api/objects` must accept the generic query AST. They push it into `$match` when possible; otherwise they use the in-memory executor from P1-07.

Parity is checked against the snapshots `oracle/fixtures/*/views/<view>.json`.

### Hooks: one file per trigger

`web/src/server/hooks/<table>/<trigger>.ts` implements the `TriggerHook` contract. The repository (P1-04) runs hooks with SQLite semantics:

- per row (`FOR EACH ROW`);
- in the order BEFORE, then the write, then AFTER; INSTEAD OF where defined;
- an optional `WHEN` predicate;
- in the legacy firing order (most recently created trigger first), as recorded in db-triggers.md and encoded in the registry (P1-02);
- with `recursive_triggers = OFF`: a hook never re-fires itself while it is on the stack, but writes it performs do fire other hooks;
- `INSERT OR REPLACE` does not fire delete hooks;
- `RAISE(ABORT, 'msg')` throws a `ConstraintError` carrying the exact message, and the transaction rolls back.

Parity is checked with `expectTriggerParity` against a SQLite copy of the fixture (P1-12).

### Caches

The cache tables (`cache__*`) stay as collections maintained by the same hooks, with the same semantics. Removing a cache is an optimisation for later, after parity is proven.

### Legacy SQL functions

| SQL function | Replacement |
|---|---|
| `grocy_user_setting(key)` | reads the request user's setting from the context |
| `regexp` | JavaScript `RegExp` |
| `ceil` | `Math.ceil` |
| `datetime('now', 'localtime')` | `clock.now()` |

## Consequences

- There is a 1:1 checklist and a 1:1 owner for every piece of SQL logic.
- Raw SQL inside PHP services (`ExecuteDbQuery`/`ExecuteDbStatement`, about 30 places) is ported by the WP that owns that service method ([reference/services.md](../reference/services.md)).

## Alternatives considered

- **MongoDB views (`createView`):** no recursion, hard to test in isolation, and no transactional triggers to go with them.
- **Change streams for triggers:** asynchronous and outside the transaction, so consistency would break.
- **Mongoose middleware (`pre`/`post` hooks):** does not run for `updateMany`/`deleteMany` per document without extra work, ordering is implicit, and it is easy to bypass. The explicit repository is safer.
