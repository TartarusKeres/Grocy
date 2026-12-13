# P3-06 · API: external barcode lookup

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | B4 |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-17](P2-17-external-barcode-lookup-plugins.md) |
| Unblocks | [P4-10](P4-10-camera-barcode-scanner.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Label print endpoints, thermal print and external lookup.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- External barcode lookup only (`/api/stock/barcodes/external-lookup/{barcode}`). All `printlabel` routes and `/api/print/shoppinglist/thermal` are dropped (their stubs get the dropped marker).
- Integration tests instead of golden files.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/printing/**`
- `oracle/golden/printing/**`
- `web/src/app/api/batteries/[batteryId]/printlabel/route.ts`
- `web/src/app/api/chores/[choreId]/printlabel/route.ts`
- `web/src/app/api/print/shoppinglist/thermal/route.ts`
- `web/src/app/api/recipes/[recipeId]/printlabel/route.ts`
- `web/src/app/api/stock/barcodes/external-lookup/[barcode]/route.ts`
- `web/src/app/api/stock/entry/[entryId]/printlabel/route.ts`
- `web/src/app/api/stock/products/[productId]/printlabel/route.ts`
- `web/src/app/api/stock/barcodes/external-lookup/[barcode]/route.int.test.ts` (adopted from nobody: test next to owned file)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-06
- `controllers/Api/PrintApiController.php`
- `controllers/Api/*Controller.php (printlabel methods)`

## Tasks

- [ ] 5 `printlabel` routes, `/api/print/shoppinglist/thermal`, `/api/stock/barcodes/external-lookup/{barcode}` (`add` query param). _(not applicable: ADR-011)_

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/stock/barcodes/external-lookup/{barcode}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/products/{productId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/stock/entry/{entryId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/recipes/{recipeId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/chores/{choreId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/print/shoppinglist/thermal` (SHOPPINGLIST) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/batteries/{batteryId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists**
- `web/src/app/api/stock/barcodes/external-lookup/[barcode]/route.ts`: `GET` (MASTER_DATA_EDIT) = port of `StockApiController::ExternalBarcodeLookup`. Calls `externalBarcodeLookup(ctx, barcode, add)` from `@/server/services/barcode-lookup` and returns its output as JSON (`null` when nothing was found; with add, the output carries the new product `id`).
- `route.int.test.ts` next to it (edge fixture, a user `.mjs` plugin in a temp data path, Demo plugin): output, add=true, add=1, null, duplicate name, plugin errors, missing plugin, 403.
- The 5 `printlabel` routes and `/api/print/shoppinglist/thermal` keep their stubs with `// Dropped by ADR-011`.

**Decisions**: `p3-06-lookup-errors-and-add`.

**Deviations**: none from legacy. Note `add=1` does NOT add (legacy compares the string query value with int 1); only `add=true` adds. Every thrown Error (plugin, network, constraint) answers 400 `{error_message}` like legacy's catch-all; HttpErrors keep their status.

**Tips for dependants**
- Stock pages (product form "lookup" flow): call `GET /api/stock/barcodes/external-lookup/{barcode}?add=true`, then open the product edit page with the returned `id`; a `null` body means nothing found.
- Route tests that need a plugin: write a `.mjs` file into `<tmp>/plugins/` and set `ctx.config.dataPath` plus `settings.STOCK_BARCODE_LOOKUP_PLUGIN` (see this route's test).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-911c · External barcode lookup API route with integration tests; print routes marked dropped (ADR-011)
