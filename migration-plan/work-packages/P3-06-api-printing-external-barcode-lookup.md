# P3-06 · API: printing & external barcode lookup

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | M (about one session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-17](P2-17-external-barcode-lookup-plugins.md), [P2-20](P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md) |
| Unblocks | [P4-04](P4-04-product-picker-barcode-workflows.md), [P5-06](P5-06-page-product-form.md), [P5-08](P5-08-page-purchase.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P6-01](P6-01-client-runtime-behaviours-web-manifest.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Label print endpoints, thermal print and external lookup.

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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-06
- `controllers/Api/PrintApiController.php`
- `controllers/Api/*Controller.php (printlabel methods)`

## Tasks

- [ ] 5 `printlabel` routes, `/api/print/shoppinglist/thermal`, `/api/stock/barcodes/external-lookup/{barcode}` (`add` query param).

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `GET /api/stock/barcodes/external-lookup/{barcode}` (MASTER_DATA_EDIT) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/stock/products/{productId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/stock/entry/{entryId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/recipes/{recipeId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/chores/{choreId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/print/shoppinglist/thermal` (SHOPPINGLIST) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/batteries/{batteryId}/printlabel` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
