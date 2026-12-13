# P2-12 · Meal plan

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | B2 |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Meal plan logic (the internal per-day/per-week recipes are created by triggers).

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/meal-plan/**`
- `web/src/server/readmodels/meal_plan_internal_recipe_relation.ts`
- `web/src/server/hooks/meal_plan/create_internal_recipe.ts`
- `web/src/server/hooks/meal_plan/remove_internal_recipe.ts`
- `web/src/server/hooks/meal_plan/update_internal_recipe.ts`
- `web/src/server/hooks/meal_plan_sections/prevent_internal_meal_plan_section_removal.ts`
- `web/src/server/hooks/recipes/remove_recipe_from_meal_plans.int.test.ts` (adopted from P2-10: recipe-delete-parity note from P2-10: compare internal recipes now that meal_plan hooks exist)
- `web/src/server/hooks/meal_plan/create_internal_recipe.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/meal_plan/remove_internal_recipe.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/meal_plan/update_internal_recipe.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/hooks/meal_plan_sections/prevent_internal_meal_plan_section_removal.int.test.ts` (adopted from nobody: test next to owned file)
- `web/src/server/readmodels/meal_plan_internal_recipe_relation.int.test.ts` (adopted from nobody: test next to owned file)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-12
- `controllers/RecipesController.php (MealPlan)`
- `migrations/0260.sql (internal recipe triggers)`

## Tasks

- [x] Hooks creating/updating/removing internal recipes, internal section protection, read model `meal_plan_internal_recipe_relation`, service queries used by the meal plan page (week ranges incl. `MEAL_PLAN_FIRST_DAY_OF_WEEK` = -1 meaning today).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [x] `meal_plan_internal_recipe_relation` (26 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [x] `meal_plan.create_internal_recipe` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [x] `meal_plan.remove_internal_recipe` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [x] `meal_plan.update_internal_recipe` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [x] `meal_plan_sections.prevent_internal_meal_plan_section_removal` (BEFORE DELETE, fire order 1/1, RAISE) -> trigger-parity test

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (`web/src/server/services/meal-plan/`, barrel `@/server/services/meal-plan`)
- `internal-recipes.ts`: `rebuildDayAndWeekRecipes(repo, day)`, `createShadowRecipe(repo, id)`, `enforceEmptyAsNull(repo, id)`, constants `MEALPLAN_DAY|WEEK|SHADOW`. Shared body of the 3 meal_plan triggers, ported statement by statement through the hook repository.
- `sql.ts`: `strftimeYearWeek` (STRFTIME('%Y-%W')), `mealPlanWeekName` (LTRIM(…,'0')), `mealPlanShadowName` (day#id), `castText`, `parseSqliteDate`.
- `relation.ts`: `computeMealPlanInternalRecipeRelation(rawRepo)` (the view, UNION order day, recipe_id).
- `page.ts`: `getMealPlanPageData(ctx, { start, days })` = RecipesController::MealPlan queries (events with recipe/productDetails, normal recipes by name NOCASE, internalRecipes + week recipe of `start`, recipesResolved filtered to them, mealplanSections / usedMealplanSections by sort_number, weekRecipe, timespan); `mealPlanTimespan(today, query)`, `isInTimespan`, `mealPlanFirstDayOfWeek(settings, today)` (-1 = today's weekday, falls back to CALENDAR_FIRST_DAY_OF_WEEK).
- Hooks `create_internal_recipe`, `update_internal_recipe`, `remove_internal_recipe`, `prevent_internal_meal_plan_section_removal`; read model `meal_plan_internal_recipe_relation`. Trigger parity on edge/empty incl. '' ids, week 00, datetime days, multi-row updates, delete-all; read-model parity on empty/demo/edge.
- Adopted P2-10's `remove_recipe_from_meal_plans.int.test.ts`: now also compares recipes, recipes_pos, recipes_nestings (note recipe-delete-parity resolved).

**Decisions**: `p2-12-meal-plan` (literal port incl. quirks: day change leaves the old shadow recipe; SQLite date-format subset; page service scope).

**Deviations**: none known. Legacy rejects a product entry whose unit has no conversion (recipes_pos qu check) or with '' product_id; tests assert the same error.

**Tips for dependants**
- P5-15 (meal plan page): call `getMealPlanPageData(ctx, searchParams)`; load products_view, quantity_units and quantity_unit_conversions_resolved from their read models; `mealPlanFirstDayOfWeek(ctx.config.settings, now)` for the calendar.
- P3-08 / API: writes to meal_plan just go through the repository; the hooks maintain internal recipes. Internal recipe ids are negative and change on every meal_plan write.
- Week recipe names are `YYYY-WW` with Monday-based %W (week 00 before the first Monday).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-eaee · Meal plan: internal recipe triggers, section guard, meal_plan_internal_recipe_relation, page queries; recipe-delete parity extended
- 2026-12-13 · agent-eaee · Meal plan: internal recipe triggers, section guard, meal_plan_internal_recipe_relation, page queries; recipe-delete parity extended
- 2026-12-13 · agent-eaee · Meal plan: internal recipe triggers, section guard, meal_plan_internal_recipe_relation, page queries; recipe-delete parity extended
- 2026-12-13 · agent-eaee · Meal plan: internal recipe triggers, section guard, meal_plan_internal_recipe_relation, page queries; recipe-delete parity extended
- 2026-12-13 · agent-eaee · Meal plan: internal recipe triggers, section guard, meal_plan_internal_recipe_relation, page queries; recipe-delete parity extended
