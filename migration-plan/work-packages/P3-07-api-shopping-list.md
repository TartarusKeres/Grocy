# P3-07 · API: shopping list

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S (< half a session) |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P0-03](P0-03-contract-test-harness-record-verify.md), [P2-09](P2-09-shopping-lists.md) |
| Unblocks | [P5-07](P5-07-pages-stock-overview-stock-entries-entry-form-la.md), [P5-08](P5-08-page-purchase.md), [P5-12](P5-12-pages-shopping-list-list-form-item-form-settings.md), [P8-01](P8-01-full-api-compatibility-verification.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Shopping list API.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/shoppinglist/**`
- `oracle/golden/shoppinglist/**`
- `web/src/app/api/stock/shoppinglist/add-expired-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-missing-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-overdue-products/route.ts`
- `web/src/app/api/stock/shoppinglist/add-product/route.ts`
- `web/src/app/api/stock/shoppinglist/clear/route.ts`
- `web/src/app/api/stock/shoppinglist/copy/route.ts`
- `web/src/app/api/stock/shoppinglist/remove-product/route.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-07
- `controllers/Api/StockApiController.php (shopping list methods)`

## Tasks

- [ ] 7 `/api/stock/shoppinglist/*` operations.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `POST /api/stock/shoppinglist/add-missing-products` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/add-overdue-products` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/add-expired-products` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/copy` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/clear` (SHOPPINGLIST_ITEMS_DELETE) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/add-product` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/stock/shoppinglist/remove-product` (SHOPPINGLIST_ITEMS_DELETE) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
