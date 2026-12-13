// Owner WP: P2-12
import "server-only";

import type { Repository } from "@/server/contracts";
import { stored } from "@/server/services/products";
import { compareStored, type StoredValue } from "@/server/services/quantity-units";

import { MEALPLAN_DAY, MEALPLAN_SHADOW, MEALPLAN_WEEK } from "./internal-recipes";
import { castText, mealPlanShadowName, mealPlanWeekName } from "./sql";

export interface MealPlanInternalRecipeRelation {
  day: StoredValue;
  recipe_id: number;
}

/**
 * The view `meal_plan_internal_recipe_relation` from raw values: three joins of meal_plan with
 * the internal day / week / shadow recipes, UNIONed (deduplicated, sorted by day, recipe_id).
 */
export async function computeMealPlanInternalRecipeRelation(
  repo: Repository,
): Promise<MealPlanInternalRecipeRelation[]> {
  const mealPlan = await repo.find("meal_plan");
  const recipes = await repo.find("recipes", {
    type: { $in: [MEALPLAN_DAY, MEALPLAN_WEEK, MEALPLAN_SHADOW] },
  } as never);
  const byKey = new Map<string, number[]>();
  for (const r of recipes) {
    const name = stored(r.name);
    if (typeof name !== "string") continue;
    const key = `${String(r.type)}\u0000${name}`;
    const ids = byKey.get(key);
    if (ids) ids.push(Number(r.id));
    else byKey.set(key, [Number(r.id)]);
  }
  const seen = new Set<string>();
  const out: MealPlanInternalRecipeRelation[] = [];
  for (const mp of mealPlan) {
    const day = stored(mp.day);
    const joins: [string, string | null][] = [
      [MEALPLAN_DAY, castText(mp.day)],
      [MEALPLAN_WEEK, mealPlanWeekName(mp.day)],
      [MEALPLAN_SHADOW, mealPlanShadowName(mp.day, mp.id)],
    ];
    for (const [type, name] of joins) {
      if (name === null) continue;
      for (const recipeId of byKey.get(`${type}\u0000${name}`) ?? []) {
        const key = JSON.stringify([typeof day, day, recipeId]);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ day, recipe_id: recipeId });
      }
    }
  }
  return out.sort((a, b) => compareStored(a.day, b.day) || a.recipe_id - b.recipe_id);
}
