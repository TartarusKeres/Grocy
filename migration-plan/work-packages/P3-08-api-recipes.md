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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P3-08
- `controllers/Api/RecipesApiController.php`

## Tasks

- [ ] Fulfillment (single/all, with query filtering), consume, copy, add not fulfilled products to shopping list.

### Operations (see [api-endpoints.md](../reference/api-endpoints.md))

- [ ] `POST /api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist` (SHOPPINGLIST_ITEMS_ADD) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/recipes/{recipeId}/fulfillment` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/recipes/{recipeId}/consume` (STOCK_CONSUME) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `GET /api/recipes/fulfillment` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js
- [ ] `POST /api/recipes/{recipeId}/copy` (no explicit permission) - scenario + golden recorded against PHP, verified against Next.js

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
