// Owner WP: P2-12
import "server-only";

import type { Repository, TableRow } from "@/server/contracts";
import { stored } from "@/server/services/products";
import {
  compareStored,
  sqlEquals,
  sqlFilterValue,
  type StoredValue,
} from "@/server/services/quantity-units";
import { groupKey, sum } from "@/server/services/stock/queries/sql";

import { castText, mealPlanShadowName, mealPlanWeekName, strftimeYearWeek } from "./sql";

/**
 * The shared body of the meal plan triggers `create_internal_recipe`, `update_internal_recipe`
 * and `remove_internal_recipe` (migrations/0260.sql, 0139.sql): statement by statement, through
 * the hook repository so nested recipe hooks fire. All values are raw (SQLite semantics).
 */

export const MEALPLAN_DAY = "mealplan-day";
export const MEALPLAN_WEEK = "mealplan-week";
export const MEALPLAN_SHADOW = "mealplan-shadow";

type MealPlanRow = TableRow<"meal_plan">;

/** `(SELECT MIN(id) - 1 FROM recipes)`: undefined (= NULL, auto id) on an empty table. */
async function nextInternalRecipeId(repo: Repository): Promise<number | undefined> {
  const first = await repo.findOne("recipes", {}, { sort: [["id", "asc"]] });
  return first ? Number(first.id) - 1 : undefined;
}

/** `(SELECT id FROM recipes WHERE name = ? AND type = ?)`: the lowest id (ix_recipes order). */
async function recipeIdByName(
  repo: Repository,
  name: string | null,
  type: string,
): Promise<number | null> {
  if (name === null) return null;
  const row = await repo.findOne("recipes", { name, type }, { sort: [["id", "asc"]] });
  return row ? Number(row.id) : null;
}

/** `INSERT INTO recipes (id, name, type) VALUES ((SELECT MIN(id) - 1 FROM recipes), ?, ?)`. */
async function insertInternalRecipe(
  repo: Repository,
  name: string | null,
  type: string,
  replace = false,
): Promise<void> {
  const id = await nextInternalRecipeId(repo);
  const values = { ...(id === undefined ? {} : { id }), name: name as string, type };
  if (replace) await repo.insertOrReplace("recipes", values);
  else await repo.insert("recipes", values);
}

/** Groups rows like SQL `GROUP BY`, in SQLite's sorter order (ascending by the key columns). */
function groupBy<R>(rows: readonly R[], key: (row: R) => StoredValue[]): R[][] {
  const groups = new Map<string, { key: StoredValue[]; rows: R[] }>();
  for (const row of rows) {
    const k = key(row);
    const id = groupKey(k);
    const group = groups.get(id);
    if (group) group.rows.push(row);
    else groups.set(id, { key: k, rows: [row] });
  }
  return [...groups.values()]
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) {
        const c = compareStored(a.key[i] ?? null, b.key[i] ?? null);
        if (c !== 0) return c;
      }
      return 0;
    })
    .map((g) => g.rows);
}

/**
 * The first part of all three triggers: recreate the day and week recipes of `day` and refill
 * their nestings (recipe entries) and ingredients (product entries).
 */
export async function rebuildDayAndWeekRecipes(repo: Repository, day: unknown): Promise<void> {
  const dayName = castText(day);
  const weekName = mealPlanWeekName(day);

  // -- Create a recipe per day
  if (dayName !== null) await repo.delete("recipes", { name: dayName, type: MEALPLAN_DAY });
  await insertInternalRecipe(repo, dayName, MEALPLAN_DAY, true);

  // -- Create a recipe per week
  if (weekName !== null) await repo.delete("recipes", { name: weekName, type: MEALPLAN_WEEK });
  await insertInternalRecipe(repo, weekName, MEALPLAN_WEEK);

  // -- Delete all current nestings entries for the day and week recipe
  const internalIds = [
    ...(dayName === null ? [] : await repo.find("recipes", { name: dayName, type: MEALPLAN_DAY })),
    ...(weekName === null
      ? []
      : await repo.find("recipes", { name: weekName, type: MEALPLAN_WEEK })),
  ].map((r) => r.id);
  await repo.delete("recipes_nestings", { recipe_id: { $in: internalIds } } as never);

  const dayRecipeId = await recipeIdByName(repo, dayName, MEALPLAN_DAY);
  const weekRecipeId = await recipeIdByName(repo, weekName, MEALPLAN_WEEK);
  const dayValue = stored(day);
  const week = strftimeYearWeek(day);
  const all = await repo.find("meal_plan");
  const onDay = all.filter((r) => sqlEquals(stored(r.day), dayValue));
  const inWeek = week === null ? [] : all.filter((r) => strftimeYearWeek(r.day) === week);

  // -- Add all recipes for this day / week as included recipes in the day / week recipe
  for (const [recipeId, rows] of [
    [dayRecipeId, onDay],
    [weekRecipeId, inWeek],
  ] as const) {
    const recipes = rows.filter((r) => r.type === "recipe" && stored(r.recipe_id) !== null);
    for (const group of groupBy(recipes, (r) => [stored(r.recipe_id)])) {
      await repo.insert("recipes_nestings", {
        recipe_id: recipeId as number,
        includes_recipe_id: group[0]!.recipe_id as number,
        servings: sum(group.map((r) => stored(r.recipe_servings))) as number,
      });
    }
  }

  // -- Add all products for this day / week as ingredients in the day / week recipe
  for (const [recipeId, rows] of [
    [dayRecipeId, onDay],
    [weekRecipeId, inWeek],
  ] as const) {
    const products = rows.filter((r) => r.type === "product" && stored(r.product_id) !== null);
    for (const group of groupBy(products, (r) => [stored(r.product_id), stored(r.product_qu_id)])) {
      await repo.insert("recipes_pos", {
        recipe_id: recipeId as number,
        product_id: group[0]!.product_id as number,
        amount: sum(group.map((r) => stored(r.product_amount))) as number,
        qu_id: group[0]!.product_qu_id,
      });
    }
  }
}

/** `-- Create a shadow recipe per meal plan recipe` (both INSERTs; reads the entry's current row). */
export async function createShadowRecipe(repo: Repository, id: unknown): Promise<void> {
  const row = await repo.findOne("meal_plan", { id: sqlFilterValue(id) });
  if (!row || row.type !== "recipe" || stored(row.recipe_id) === null) return;
  const name = mealPlanShadowName(row.day, row.id);
  await insertInternalRecipe(repo, name, MEALPLAN_SHADOW);
  await repo.insert("recipes_nestings", {
    recipe_id: (await recipeIdByName(repo, name, MEALPLAN_SHADOW)) as number,
    includes_recipe_id: row.recipe_id as number,
    servings: row.recipe_servings,
  });
}

/** `-- Enforce "when empty then null" for certain columns` (each UPDATE fires meal_plan hooks). */
export async function enforceEmptyAsNull(repo: Repository, id: unknown): Promise<void> {
  for (const column of ["recipe_id", "product_id", "product_qu_id"] as const) {
    await repo.update(
      "meal_plan",
      { id: sqlFilterValue(id), [column]: "" } as never,
      {
        [column]: null,
      } as Partial<MealPlanRow>,
    );
  }
}
