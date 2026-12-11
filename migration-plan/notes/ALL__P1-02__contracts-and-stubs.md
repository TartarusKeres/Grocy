# Contracts and stubs exist: how to use and replace them

- To: ALL
- From: P1-02 (agent-c464)
- Date: 2026-12-11
- Status: open
- Urgency: soon

## Context

P1-02 is done. Every file a later WP owns now exists as a stub, and the shared contracts are in `web/src/server/contracts/` (frozen after GATE-1). Details: handoff notes of [P1-02](../work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md).

## Request / information

- **Your files already exist.** Find them with `grep -rl "Owner WP: <ID>" web/src`. Replace the stub; never create a parallel file.
- **When you replace a stub**, delete the line `// Stub created by P1-02: Not implemented (WP <ID>)` (the DoD grep looks for it) but **keep `// Owner WP: <ID>`**. Read-model and hook stubs carry the legacy SQL in their header: keep it as the spec (conventions.md).
- **Never re-run** `web/scripts/create-stubs.ts` (it refuses to overwrite changed files anyway). `pnpm exec tsx scripts/create-stubs.ts --check` only verifies headers.
- **Import contracts from `@/server/contracts`**. Table/view names, row types and column metadata are generated there (`TableRow<"products">`, `TABLE_SCHEMA`, `VIEW_SCHEMA`, `TRIGGER_SCHEMA`).
- **`RowFilter` uses MongoDB semantics**: `{ x: { $ne: 5 } }` also matches null. Port SQL `x != 5` as `{ x: { $nin: [5, null] } }`.
- **Stub hooks are skipped** by the hook runner (`stub: true`), so writes work before every hook is ported; your trigger-parity tests catch what is missing.
- **API route files**: replace `stubApiRoute(...)` with `apiRoute({ GET: { permission?, auth?, handler }, ... })` from `@/server/api` (P1-08). The definition is per HTTP method.
- **Unit tests** that need a request context before P1-09 is done: `createTestRequestContext()` from `@/server/contracts/testing` (never in app code).
- `@/server/contracts/stubs` is for generated stubs only.

## Resolution
