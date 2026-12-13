# P2-11 · Recipes: operations

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-08](P2-08-stock-bookings-ii-consume-open-transfer-undo.md), [P2-09](P2-09-shopping-lists.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md) |
| Unblocks | [P3-08](P3-08-api-recipes.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Consume recipe, copy recipe, add not-fulfilled products to the shopping list, fulfillment queries.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/recipes/operations/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-11
- `services/RecipesService.php`
- `controllers/Api/RecipesApiController.php`

## Tasks

- [ ] `consumeRecipe` (incl. nested recipes, `not_check_stock_fulfillment`, produces product when recipe has `product_id`), `copyRecipe` (positions, nestings, userfields), `addNotFulfilledProductsToShoppingList(excludedProductIds)`, fulfillment for one/all recipes. _(not applicable: ADR-011)_

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/server/services/recipes/operations/`, barrel `@/server/services/recipes/operations`)
- `consumeRecipe(ctx, recipeId, { newId? })` → consume transaction id. Port of ConsumeRecipe: positions of `recipes_pos_resolved` (nested included) with stock > 0 and not only-check-single-unit, amount = min(recipe, stock), `consumeProduct` with substitution + exact amount, one transaction id, all in one transaction. Then (own transaction) "produces product": `addProduct` self-production of `desired_servings`, price = costs_per_serving read after consuming, note = recipe name; mealplan-shadow recipes use the original recipe's product and the meal plan entry's servings.
- `copyRecipe(ctx, recipeId)` → new id ("Copy of %s"; positions, nestings; no userfields).
- `addNotFulfilledProductsToShoppingList(ctx, recipeId, excludedProductIds?)` (ids compared loosely, strings ok).
- `getRecipeFulfillment(ctx, recipeId)` (one `recipes_resolved` row) and `getRecipesFulfillment(ctx, options?)` (= getRecipesResolved with where/query/order).
- `RECIPE_NOT_FOUND`, `RECIPE_TYPE`.

**Tests**: `operations.int.test.ts` (edge, 14 tests). Consume and shopping list expectations were captured from the live oracle (consume recipe 1 with product 18, shadow -5, the recipe 3 failure, add-not-fulfilled for 3, excluded, a Saffron only-check recipe, not_check_shoppinglist). Copy is SQL-replay parity.

**Decisions**: `mp decide p2-11-recipe-operations` (transactions, NotFoundError, kept AddNotFulfilled quirks).

**Tips for dependants**
- P3-08 API: `/recipes/{id}/consume` → consumeRecipe (204), `/copy` → `{ created_object_id }`, `/add-not-fulfilled-products-to-shoppinglist` body `excludedProductIds`, `/recipes/fulfillment` → getRecipesFulfillment with the parsed query, `/recipes/{id}/fulfillment` → getRecipeFulfillment.
- Consuming edge recipe 3 fails in legacy too ("Amount to be consumed cannot be > current unopened stock amount …"): use recipe 1/5 for happy paths.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-b126 · consumeRecipe, copyRecipe, addNotFulfilledProductsToShoppingList, fulfillment queries; 14 edge tests checked against the live oracle
