# P3-08 · API: recipes

| | |
|---|---|
| Phase | [3 – REST API (compatibility layer)](../phases/phase-3-rest-api.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-11](P2-11-recipes-operations.md) |
| Unblocks | [P5-13](P5-13-page-recipes-overview.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md), [P5-15](P5-15-pages-meal-plan-sections.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04b](P8-04b-security-review-full.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Recipes API.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Integration tests against Next.js instead of PHP scenarios + golden files.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `oracle/scenarios/recipes/**`
- `oracle/golden/recipes/**`
- `web/src/app/api/recipes/[recipeId]/add-not-fulfilled-products-to-shoppinglist/route.ts`
- `web/src/app/api/recipes/[recipeId]/consume/route.ts`
- `web/src/app/api/recipes/[recipeId]/copy/route.ts`
- `web/src/app/api/recipes/[recipeId]/fulfillment/route.ts`
- `web/src/app/api/recipes/fulfillment/route.ts`
- `web/src/app/api/recipes/fulfillment/route.int.test.ts` (adopted from nobody: test next to owned route)
- `web/src/app/api/recipes/[recipeId]/fulfillment/route.int.test.ts` (adopted from nobody: test next to owned route)
- `web/src/app/api/recipes/[recipeId]/consume/route.int.test.ts` (adopted from nobody: test next to owned route)
- `web/src/app/api/recipes/[recipeId]/copy/route.int.test.ts` (adopted from nobody: test next to owned route)
- `web/src/app/api/recipes/[recipeId]/add-not-fulfilled-products-to-shoppinglist/route.int.test.ts` (adopted from nobody: test next to owned route)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-08
- `controllers/Api/RecipesApiController.php`

## Tasks

- [x] Fulfillment (single/all, with query filtering), consume, copy, add not fulfilled products to shopping list.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `POST /api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/recipes/{recipeId}/fulfillment` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/recipes/{recipeId}/consume` (STOCK_CONSUME) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `GET /api/recipes/fulfillment` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_
- [ ] `POST /api/recipes/{recipeId}/copy` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/app/api/recipes/`, thin adapters over `@/server/services/recipes/operations`, each with `route.int.test.ts` on `edge`)
- `GET /api/recipes/fulfillment`: every `recipes_resolved` row, `query[]`/`order`/`limit`/`offset` via `filterRows(rows, searchParams, { view: "recipes_resolved" })`. No permission.
- `GET /api/recipes/{recipeId}/fulfillment`: one `recipes_resolved` row. No permission.
- `POST /api/recipes/{recipeId}/consume` (STOCK_CONSUME): 204.
- `POST /api/recipes/{recipeId}/copy` (no permission): `{ "created_object_id": <id> }`.
- `POST /api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist` (SHOPPINGLIST_ITEMS_ADD): body `{ "excludedProductIds"?: (number|string)[] }`, 204.

**Errors**: unknown or non-numeric recipe id answers 400 `{"error_message":"Recipe does not exist"}` (fulfillment, consume, copy); service errors (e.g. the stock error of consuming edge recipe 3) answer 400 with the legacy message. add-not-fulfilled is a no-op 204 for an unknown recipe, like legacy. Status codes and messages checked on the live oracle.

**Deviations** (decision `p3-08-recipes-api`)
- Non-array `excludedProductIds` answers 400 "excludedProductIds must be an array" (legacy 500).
- Fulfillment list filters compare numerically. Legacy's SQL on the untyped view columns makes `need_fulfilled=1` return [] and `need_fulfilled<1` return every row.

**Tips for dependants** (recipes pages)
- The POSTs need a JSON body: send `{}` (P1-08 answers 400 "Bad Content-Type" without one).
- To show "enough in stock" badges, read `need_fulfilled` etc. from the fulfillment list; filtering by them server-side works here but did not in legacy.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-dca5 · Recipes API: fulfillment (list/single), consume, copy, add-not-fulfilled-products-to-shoppinglist routes over P2-11 services, integration tests, oracle-checked errors; decision p3-08-recipes-api
