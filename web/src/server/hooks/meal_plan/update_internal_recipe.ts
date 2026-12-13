// Owner WP: P2-12
// Legacy trigger `update_internal_recipe` on `meal_plan`: AFTER UPDATE, fire order 1 (final definition in migrations/0260.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import {
  MEALPLAN_SHADOW,
  castText,
  createShadowRecipe,
  enforceEmptyAsNull,
  mealPlanShadowName,
  rebuildDayAndWeekRecipes,
} from "@/server/services/meal-plan";
import { stored } from "@/server/services/products";
import { sqlEquals } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER update_internal_recipe AFTER UPDATE ON meal_plan
// BEGIN
//   /* This contains practically the same logic as the trigger create_internal_recipe */
//
//   -- Create a recipe per day
//   DELETE FROM recipes
//   WHERE name = NEW.day
//     AND type = 'mealplan-day';
//
//   INSERT OR REPLACE INTO recipes
//     (id, name, type)
//   VALUES
//     ((SELECT MIN(id) - 1 FROM recipes), NEW.day, 'mealplan-day');
//
//   -- Create a recipe per week
//   DELETE FROM recipes
//   WHERE name = LTRIM(STRFTIME('%Y-%W', NEW.day), '0')
//     AND type = 'mealplan-week';
//
//   INSERT INTO recipes
//     (id, name, type)
//   VALUES
//     ((SELECT MIN(id) - 1 FROM recipes), LTRIM(STRFTIME('%Y-%W', NEW.day), '0'), 'mealplan-week');
//
//   -- Delete all current nestings entries for the day and week recipe
//   DELETE FROM recipes_nestings
//   WHERE recipe_id IN (SELECT id FROM recipes WHERE name = NEW.day AND type = 'mealplan-day')
//     OR recipe_id IN (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', NEW.day), '0') AND type = 'mealplan-week');
//
//   -- Add all recipes for this day as included recipes in the day-recipe
//   INSERT INTO recipes_nestings
//     (recipe_id, includes_recipe_id, servings)
//   SELECT (SELECT id FROM recipes WHERE name = NEW.day AND type = 'mealplan-day'), recipe_id, SUM(recipe_servings)
//   FROM meal_plan
//   WHERE day = NEW.day
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL
//   GROUP BY recipe_id;
//
//   -- Add all recipes for this week as included recipes in the week-recipe
//   INSERT INTO recipes_nestings
//     (recipe_id, includes_recipe_id, servings)
//   SELECT (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', NEW.day), '0') AND type = 'mealplan-week'), recipe_id, SUM(recipe_servings)
//   FROM meal_plan
//   WHERE STRFTIME('%Y-%W', day) = STRFTIME('%Y-%W', NEW.day)
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL
//   GROUP BY recipe_id;
//
//   -- Add all products for this day as ingredients in the day-recipe
//   INSERT INTO recipes_pos
//     (recipe_id, product_id, amount, qu_id)
//   SELECT (SELECT id FROM recipes WHERE name = NEW.day AND type = 'mealplan-day'), product_id, SUM(product_amount), product_qu_id
//   FROM meal_plan
//   WHERE day = NEW.day
//     AND type = 'product'
//     AND product_id IS NOT NULL
//   GROUP BY product_id, product_qu_id;
//
//   -- Add all products for this week as ingredients in the week-recipe
//   INSERT INTO recipes_pos
//     (recipe_id, product_id, amount, qu_id)
//   SELECT (SELECT id FROM recipes WHERE name = LTRIM(STRFTIME('%Y-%W', NEW.day), '0') AND type = 'mealplan-week'), product_id, SUM(product_amount), product_qu_id
//   FROM meal_plan
//   WHERE STRFTIME('%Y-%W', day) = STRFTIME('%Y-%W', NEW.day)
//     AND type = 'product'
//     AND product_id IS NOT NULL
//   GROUP BY product_id, product_qu_id;
//
//   -- Create a shadow recipe per meal plan recipe
//   DELETE FROM recipes_nestings
//   WHERE recipe_id IN (SELECT id FROM recipes WHERE name IN (SELECT CAST(NEW.day AS TEXT) || '#' || CAST(NEW.id AS TEXT) FROM meal_plan WHERE day = NEW.day) AND type = 'mealplan-shadow');
//
//   DELETE FROM recipes
//   WHERE type = 'mealplan-shadow'
//     AND name = CAST(NEW.day AS TEXT) || '#' || CAST(NEW.id AS TEXT);
//
//   INSERT INTO recipes
//     (id, name, type)
//   SELECT (SELECT MIN(id) - 1 FROM recipes), CAST(NEW.day AS TEXT) || '#' || CAST(id AS TEXT), 'mealplan-shadow'
//   FROM meal_plan
//   WHERE id = NEW.id
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL;
//
//   INSERT INTO recipes_nestings
//     (recipe_id, includes_recipe_id, servings)
//   SELECT (SELECT id FROM recipes WHERE name = CAST(NEW.day AS TEXT) || '#' || CAST(meal_plan.id AS TEXT) AND type = 'mealplan-shadow'), recipe_id, recipe_servings
//   FROM meal_plan
//   WHERE id = NEW.id
//     AND type = 'recipe'
//     AND recipe_id IS NOT NULL;
//
//   -- Enforce "when empty then null" for certain columns
//   UPDATE meal_plan
//   SET recipe_id = NULL
//   WHERE id = NEW.id
//     AND recipe_id = '';
//
//   UPDATE meal_plan
//   SET product_id = NULL
//   WHERE id = NEW.id
//     AND product_id = '';
//
//   UPDATE meal_plan
//   SET product_qu_id = NULL
//   WHERE id = NEW.id
//     AND product_qu_id = '';
// END

export const update_internal_recipe: TriggerHook<"meal_plan", "UPDATE"> = {
  name: "update_internal_recipe",
  table: "meal_plan",
  timing: "AFTER",
  event: "UPDATE",
  async run(ctx, NEW) {
    const repo = ctx.repository;
    await rebuildDayAndWeekRecipes(repo, NEW.day);

    // -- Create a shadow recipe per meal plan recipe
    const name = mealPlanShadowName(NEW.day, NEW.id);
    const day = stored(NEW.day);
    const dayHasEntries = (await repo.find("meal_plan")).some((r) => sqlEquals(stored(r.day), day));
    if (name !== null && dayHasEntries) {
      const shadows = await repo.find("recipes", { name, type: MEALPLAN_SHADOW });
      await repo.delete("recipes_nestings", {
        recipe_id: { $in: shadows.map((r) => r.id) },
      } as never);
    }
    if (name !== null && castText(NEW.day) !== null) {
      await repo.delete("recipes", { type: MEALPLAN_SHADOW, name });
    }
    await createShadowRecipe(repo, NEW.id);
    await enforceEmptyAsNull(repo, NEW.id);
  },
};
