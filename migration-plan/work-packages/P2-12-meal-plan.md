# P2-12 · Meal plan

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md), [P2-10](P2-10-recipes-resolution-read-models-integrity.md) |
| Unblocks | [P2-16](P2-16-calendar-events-ical.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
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

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-12
- `controllers/RecipesController.php (MealPlan)`
- `migrations/0260.sql (internal recipe triggers)`

## Tasks

- [ ] Hooks creating/updating/removing internal recipes, internal section protection, read model `meal_plan_internal_recipe_relation`, service queries used by the meal plan page (week ranges incl. `MEAL_PLAN_FIRST_DAY_OF_WEEK` = -1 meaning today).

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `meal_plan_internal_recipe_relation` (26 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `meal_plan.create_internal_recipe` (AFTER INSERT, fire order 1/1) -> trigger-parity test
- [ ] `meal_plan.remove_internal_recipe` (AFTER DELETE, fire order 1/1) -> trigger-parity test
- [ ] `meal_plan.update_internal_recipe` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [ ] `meal_plan_sections.prevent_internal_meal_plan_section_removal` (BEFORE DELETE, fire order 1/1, RAISE) -> trigger-parity test

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
