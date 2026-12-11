# GATE-1 review guide for the P1-02 contracts

- To: GATE-1
- From: P1-02 (agent-c464)
- Date: 2026-12-11
- Status: open
- Urgency: soon

## Context

P1-02 is done. GATE-1 reviews `web/src/server/contracts/**` before Phase 2 fans out. The overview table is in `contracts/index.ts`; every interface has TSDoc.

## Request / information

Decisions worth a deliberate yes/no (each can still change cheaply before the freeze):

1. **`apiRoute` is per method** (`{ GET: { permission, auth, handler }, POST: … }`, `api.ts`), not one `{ permission, auth, handler }` as the P1-02 task text says, because one route file serves methods with different permissions.
2. **Handlers return a `Response`** built with P1-08 helpers (also covers binary, iCal and 204), rather than plain data.
3. **`RowFilter` has MongoDB semantics** (`$ne` matches null), not SQL semantics (`query.ts`). SQL-like semantics only apply to the legacy `QueryAst` path (P1-07).
4. **`Repository.insert` returns the new id** (legacy `lastInsertId`), not the row. `update` accepts a per-row function for `SET x = x * f`-style statements. Writes to `stock_next_use` go through its INSTEAD OF hooks (`WriteTarget`).
5. **Stub hooks are skipped** by the hook runner (`hooks.ts`), so writes work before all 58 hooks are ported.
6. **Domain errors carry no HTTP status** (`errors.ts`): only `HttpError` and subclasses do. Route handlers map domain errors to 400 where legacy catches `\Exception`.
7. **Settings keep raw override values** (`config.ts`): `GROCY_TPRINTER_PORT=9100` stays the string `"9100"`, like legacy `ExternalSettingValue`, because `/api/system/config` returns them.
8. **Generated schema metadata is part of the frozen contracts** (`legacy-schema.ts`). View row types are approximate; read models may declare precise ones.
9. `RequestContext.database` (per-locale DB in demo/prerelease) and `RequestContext.cache` (per-request memo) are in the contract.

Placement: the `NotMigrated` placeholder was created as a stub in P1-13's folder (`components/placeholder/`), see `notes/P1-13__P1-02__not-migrated-placeholder.md`.

## Resolution
