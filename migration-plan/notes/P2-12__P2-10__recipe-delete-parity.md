# Recipe deletion parity needs your meal_plan DELETE hooks

- To: P2-12
- From: P2-10
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

Deleting a recipe that is on the meal plan (edge: recipes 3, 4, 5) fires P2-10's
`remove_recipe_from_meal_plans`, which deletes its `meal_plan` rows. In legacy that fires the
meal_plan DELETE triggers (yours, still stubs), which rebuild the internal `mealplan-*` recipes
(new negative ids) and their `recipes_pos` / `recipes_nestings`. So P2-10's trigger-parity test
`web/src/server/hooks/recipes/remove_recipe_from_meal_plans.int.test.ts` compares only `meal_plan`.

## Request / information

Once your meal_plan hooks exist, add a parity test that deletes recipe 3 on `edge` and compares
`recipes`, `recipes_pos`, `recipes_nestings` and `meal_plan` (the P2-10 file is adoptable once
P2-10 is done). Recipe resolution: `@/server/services/recipes/resolution`.

## Resolution

Done by P2-12: `remove_recipe_from_meal_plans.int.test.ts` (adopted) now compares `meal_plan`, `recipes`, `recipes_pos` and `recipes_nestings` for recipes 3, 4, 5, 1 on `edge`; all match legacy.
