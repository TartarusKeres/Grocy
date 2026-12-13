// Owner WP: P2-12
// Legacy trigger `remove_internal_recipe` on `meal_plan`: AFTER DELETE, fire order 1 (final definition in migrations/0139.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import {
  MEALPLAN_SHADOW,
  mealPlanShadowName,
  rebuildDayAndWeekRecipes,
} from "@/server/services/meal-plan";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER remove_internal_recipe AFTER DELETE ON meal_plan
// BEGIN
//   /* This contains practically the same logic as the trigger create_internal_recipe */
//
//   -- Create a recipe per day
//   DELETE FROM recipes
//   WHERE name = OLD.day
//     AND type = 'mealplan-day';
//
//   INSERT OR REPLACE INTO recipes
//     (id, name, type)
//   VALUES
//     ((SELECT MIN(id) - 1 FROM recipes), OLD.day, 'mealplan-day');
//
//   -- Create a recipe per week
//   DELETE FROM recipes
//   WHERE name = LTRIM(STRFTIME('%Y-%W', OLD.day), '0')
//     AND type = 'mealplan-week';
//
//   INSERT INTO recipes
//     (id, name, type)
//   VALUES
//     ((SELECT MIN(id) - 1 FROM recipes), LTRIM(STRFTIME('%Y-%W', OLD.day), '0'), 'mealplan-week');
//
//   -- Delete all current nestings entries for the day and week recipe
//   DELETE FROM recipes_nestings
//   WHERE recipe_id IN (SELECT id FROM recipes WHERE name = OLD.day AND type = 'mealplan-day')
//     OR recipe_id IN (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', OLD.day), '0') AND type = 'mealplan-week');
//
//   -- Add all recipes for this day as included recipes in the day-recipe
//   INSERT INTO recipes_nestings
//     (recipe_id, includes_recipe_id, servings)
//   SELECT (SELECT id FROM recipes WHERE name = OLD.day AND type = 'mealplan-day'), recipe_id, SUM(recipe_servings)
//   FROM meal_plan
//   WHERE day = OLD.day
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL
//   GROUP BY recipe_id;
//
//   -- Add all recipes for this week as included recipes in the week-recipe
//   INSERT INTO recipes_nestings
//     (recipe_id, includes_recipe_id, servings)
//   SELECT (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', OLD.day), '0') AND type = 'mealplan-week'), recipe_id, SUM(recipe_servings)
//   FROM meal_plan
//   WHERE STRFTIME('%Y-%W', day) = STRFTIME('%Y-%W', OLD.day)
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL
//   GROUP BY recipe_id;
//
//   -- Add all products for this day as ingredients in the day-recipe
//   INSERT INTO recipes_pos
//     (recipe_id, product_id, amount, qu_id)
//   SELECT (SELECT id FROM recipes WHERE name = OLD.day AND type = 'mealplan-day'), product_id, SUM(product_amount), product_qu_id
//   FROM meal_plan
//   WHERE day = OLD.day
//     AND type = 'product'
//     AND product_id IS NOT NULL
//   GROUP BY product_id, product_qu_id;
//
//   -- Add all products for this week as ingredients in the week-recipe
//   INSERT INTO recipes_pos
//     (recipe_id, product_id, amount, qu_id)
//   SELECT (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', OLD.day), '0') AND type = 'mealplan-week'), product_id, SUM(product_amount), product_qu_id
//   FROM meal_plan
//   WHERE STRFTIME('%Y-%W', day) = STRFTIME('%Y-%W', OLD.day)
//     AND type = 'product'
//     AND product_id IS NOT NULL
//   GROUP BY product_id, product_qu_id;
//
//   -- Remove shadow recipes per meal plan recipe
//   DELETE FROM recipes
//   WHERE type = 'mealplan-shadow'
//     AND name NOT IN (SELECT CAST(day AS TEXT) || '#' || CAST(id AS TEXT) FROM meal_plan WHERE type = 'recipe');
// END

export const remove_internal_recipe: TriggerHook<"meal_plan", "DELETE"> = {
  name: "remove_internal_recipe",
  table: "meal_plan",
  timing: "AFTER",
  event: "DELETE",
  async run(ctx, _NEW, OLD) {
    const repo = ctx.repository;
    await rebuildDayAndWeekRecipes(repo, OLD.day);

    // -- Remove shadow recipes per meal plan recipe
    const names = (await repo.find("meal_plan", { type: "recipe" })).map((r) =>
      mealPlanShadowName(r.day, r.id),
    );
    // `name NOT IN (…)` is NULL (no row) as soon as the list holds a NULL.
    if (names.some((n) => n === null)) return;
    await repo.delete("recipes", {
      type: MEALPLAN_SHADOW,
      name: { $nin: names },
    } as never);
  },
};
