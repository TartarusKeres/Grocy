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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-10
- `services/RecipesService.php (GetRecipesResolved, GetRecipesPosResolved)`
- `migration-plan/reference/legacy-schema.sql (recipes_pos_resolved ~137 lines)`

## Tasks

- [ ] Recursive nesting resolution with servings scaling, ingredient resolution (stock amounts, QU conversion, substitutions, shopping list amounts, price factor, rounding, variable amounts), missing counts, recipe totals (costs, calories, `need_fulfilled`).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `recipes_missing_product_counts` (8 SQL lines) -> parity test on `empty`, `demo`, `edge`
- [ ] `recipes_nestings_resolved` (25 SQL lines, recursive) -> parity test on `empty`, `demo`, `edge`
- [ ] `recipes_pos_resolved` (137 SQL lines, exposed via /api/objects) -> parity test on `empty`, `demo`, `edge`
- [ ] `recipes_resolved` (20 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `recipes.cascade_recipe_removal` (AFTER DELETE, fire order 1/2) -> trigger-parity test
- [ ] `recipes.recipes_desired_servings_default` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [ ] `recipes.remove_recipe_from_meal_plans` (AFTER DELETE, fire order 2/2) -> trigger-parity test
- [ ] `recipes_nestings.prevent_infinite_nested_recipes_INS` (BEFORE INSERT, fire order 1/2, RAISE) -> trigger-parity test
- [ ] `recipes_nestings.prevent_infinite_nested_recipes_UPD` (BEFORE UPDATE, fire order 1/2, RAISE) -> trigger-parity test
- [ ] `recipes_nestings.prevent_self_nested_recipes_INS` (BEFORE INSERT, fire order 2/2, RAISE) -> trigger-parity test
- [ ] `recipes_nestings.prevent_self_nested_recipes_UPD` (BEFORE UPDATE, fire order 2/2, RAISE) -> trigger-parity test
- [ ] `recipes_pos.recipes_pos_qu_id_default` (AFTER INSERT, fire order 1/1, RAISE) -> trigger-parity test

## Out of scope

- Recipe operations (P2-11)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Parity on `edge` fixture with 3-level nesting.

## Notes & pitfalls

- `meal_plan` internal recipes (type `mealplan-*`) appear in these views; keep them.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
