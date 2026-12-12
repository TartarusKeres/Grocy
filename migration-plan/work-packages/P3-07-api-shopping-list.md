# P3-07 · API: shopping list (merged into P2-09)

> **Merged into [P2-09](P2-09-shopping-lists.md) by [ADR-011](../decisions/ADR-011-scope-reduction.md).** P2-09 owns and delivers this scope; contract scenarios and golden files are replaced by integration tests. Do not claim.

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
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
