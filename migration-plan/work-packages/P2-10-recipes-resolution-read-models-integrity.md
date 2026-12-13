# P2-10 · Recipes: resolution read models & integrity

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-03](P2-03-quantity-units-conversion-engine.md), [P2-05](P2-05-stock-current-stock-read-models-queries.md), [P2-06](P2-06-stock-history-prices-journals-caches.md), [P2-09](P2-09-shopping-lists.md) |
| Unblocks | [P2-11](P2-11-recipes-operations.md), [P2-12](P2-12-meal-plan.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Recipe fulfillment, nesting resolution and costs.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/recipes/resolution/**`
- `web/src/server/readmodels/recipes_missing_product_counts.ts`
- `web/src/server/readmodels/recipes_nestings_resolved.ts`
- `web/src/server/readmodels/recipes_pos_resolved.ts`
- `web/src/server/readmodels/recipes_resolved.ts`
- `web/src/server/hooks/recipes/cascade_recipe_removal.ts`
- `web/src/server/hooks/recipes/recipes_desired_servings_default.ts`
- `web/src/server/hooks/recipes/remove_recipe_from_meal_plans.ts`
- `web/src/server/hooks/recipes_nestings/prevent_infinite_nested_recipes_INS.ts`
- `web/src/server/hooks/recipes_nestings/prevent_infinite_nested_recipes_UPD.ts`
- `web/src/server/hooks/recipes_nestings/prevent_self_nested_recipes_INS.ts`
- `web/src/server/hooks/recipes_nestings/prevent_self_nested_recipes_UPD.ts`
- `web/src/server/hooks/recipes_pos/recipes_pos_qu_id_default.ts`
- `web/src/server/hooks/recipes/cascade_recipe_removal.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes/recipes_desired_servings_default.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes/remove_recipe_from_meal_plans.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes_nestings/prevent_infinite_nested_recipes_INS.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes_nestings/prevent_infinite_nested_recipes_UPD.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes_nestings/prevent_self_nested_recipes_INS.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes_nestings/prevent_self_nested_recipes_UPD.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/recipes_pos/recipes_pos_qu_id_default.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/recipes_missing_product_counts.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/recipes_nestings_resolved.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/recipes_pos_resolved.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/recipes_resolved.int.test.ts` (adopted from nobody: test next to owned file)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-10
- `services/RecipesService.php (GetRecipesResolved, GetRecipesPosResolved)`
- `migration-plan/reference/legacy-schema.sql (recipes_pos_resolved ~137 lines)`

## Tasks

- [x] Recursive nesting resolution with servings scaling, ingredient resolution (stock amounts, QU conversion, substitutions, shopping list amounts, price factor, rounding, variable amounts), missing counts, recipe totals (costs, calories, `need_fulfilled`).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `recipes_missing_product_counts` (8 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [x] `recipes_nestings_resolved` (25 SQL lines, recursive) -> parity test on `empty`, `demo`, `edge`
- [x] `recipes_pos_resolved` (137 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [x] `recipes_resolved` (20 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `recipes.cascade_recipe_removal` (AFTER DELETE, fire order 1/2) -> trigger-parity test
- [x] `recipes.recipes_desired_servings_default` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [x] `recipes.remove_recipe_from_meal_plans` (AFTER DELETE, fire order 2/2) -> trigger-parity test
- [x] `recipes_nestings.prevent_infinite_nested_recipes_INS` (BEFORE INSERT, fire order 1/2, RAISE) -> trigger-parity test
- [x] `recipes_nestings.prevent_infinite_nested_recipes_UPD` (BEFORE UPDATE, fire order 1/2, RAISE) -> trigger-parity test
- [x] `recipes_nestings.prevent_self_nested_recipes_INS` (BEFORE INSERT, fire order 2/2, RAISE) -> trigger-parity test
- [x] `recipes_nestings.prevent_self_nested_recipes_UPD` (BEFORE UPDATE, fire order 2/2, RAISE) -> trigger-parity test
- [x] `recipes_pos.recipes_pos_qu_id_default` (AFTER INSERT, fire order 1/1, RAISE) -> trigger-parity test

## Out of scope

- Recipe operations (P2-11)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Parity on `edge` fixture with 3-level nesting.

## Notes & pitfalls

- `meal_plan` internal recipes (type `mealplan-*`) appear in these views; keep them.

## Handoff notes

**What exists**
- `web/src/server/services/recipes/resolution/` (barrel `@/server/services/recipes/resolution`):
  - `views.ts`: the 4 views in TS from raw values (SQLite semantics): `recipesNestingsResolvedRaw` / `computeRecipesNestingsResolved(repo|StockData)`, `recipesPosResolvedRaw` / `computeRecipesPosResolved(repo|StockData, volatileInput)`, `computeRecipesMissingProductCounts`, `recipesResolvedRaw` / `computeRecipesResolved`, `nestingWouldRecurse(repo, recipeId, includesRecipeId)`, `RECIPES_POS_RESOLVED_COLUMNS`, types `NestingResolved`, `RecipePosResolved`.
  - `service.ts`: `getRecipesPosResolved(ctx)` (RecipesService::GetRecipesPosResolved), `getRecipesResolved(ctx, options?)` (GetRecipesResolved; customWhere = `options.where`/`query`), `volatileStatusInput(ctx)` (now + user's `stock_due_soon_days`).
- Read models `recipes_nestings_resolved`, `recipes_pos_resolved`, `recipes_missing_product_counts`, `recipes_resolved`: row parity on empty/demo/edge (edge has 3-level nesting and mealplan-* internal recipes).
- Hooks: `cascade_recipe_removal`, `recipes_desired_servings_default`, `remove_recipe_from_meal_plans`, `prevent_infinite_nested_recipes_INS/UPD`, `prevent_self_nested_recipes_INS/UPD`, `recipes_pos_qu_id_default`, each with a trigger-parity test (accept and RAISE cases, '' qu_id).

**Decisions** (`mp decide p2-10-recipe-resolution`): FIFO replay of the recursive CTE with a cycle guard (legacy hangs on a cycle); GROUP_CONCAT order of `product_names_comma_separated` follows SQLite's automatic covering index (sorted by need_fulfilled, need_fulfilled_with_shopping_list, costs, calories, due_score, product_name); self-nesting quirk kept (accepted while recipes_nestings is empty); userfield cleanup dropped (ADR-011).

**Gaps**
- `remove_recipe_from_meal_plans` parity compares only `meal_plan`: legacy's meal_plan DELETE triggers (P2-12, stubs) rebuild mealplan-* recipes. Note sent to P2-12 (`recipe-delete-parity`).

**Performance**: every view loads its tables and joins in memory (reuses P2-05/P2-06 stock views); the 12 parity tests run in ~10 s total.

**Tips for dependants**
- P2-11 (recipe operations: consume, add missing to shopping list): read `recipesPosResolvedRaw(createRepository(ctx, { raw: true }), await volatileStatusInput(ctx))` and filter by `recipe_id`; pass one `StockData` to share table reads.
- Recipes pages/API: `recipes_resolved` and `recipes_pos_resolved` read models (via /api/objects too).
- Housekeeping: resolved P3-02's note to P2-09 (already done by P2-09).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-4708 · Recipe resolution: 4 read models (parity empty/demo/edge) and 8 recipe hooks with trigger-parity tests
- 2026-12-13 · agent-4708 · Recipe resolution: 4 read models (parity empty/demo/edge) and 8 recipe hooks with trigger-parity tests
