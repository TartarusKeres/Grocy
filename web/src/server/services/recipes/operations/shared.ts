// Owner WP: P2-11
import "server-only";

import { NotFoundError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import type { StoredValue } from "@/server/services/quantity-units";
import { num } from "@/server/services/stock/queries/sql";

/** Legacy `\Exception` text of RecipesService / RecipesApiController. */
export const RECIPE_NOT_FOUND = "Recipe does not exist";

/** The legacy recipe types (RecipesService constants). */
export const RECIPE_TYPE = {
  MEALPLAN_DAY: "mealplan-day",
  MEALPLAN_WEEK: "mealplan-week",
  MEALPLAN_SHADOW: "mealplan-shadow",
  NORMAL: "normal",
} as const;

/** A raw repository (stored values: `''` stays `''`, like legacy PDO inside SQL). */
export function rawRepository(ctx: RequestContext) {
  return createRepository(ctx, { raw: true });
}

/** PHP `$a == $b` for the numeric ids and flags compared here (`'3' == 3`, `'' == 0` is false). */
export function looseEquals(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return a == b;
  if (a === "" || b === "") return a === b;
  const x = num(a as StoredValue);
  const y = num(b as StoredValue);
  return x !== null && y !== null && !Number.isNaN(x) && x === y;
}

/** Port of `RecipesService::RecipeExists`, throwing the legacy message. */
export async function assertRecipeExists(ctx: RequestContext, recipeId: number): Promise<void> {
  if ((await rawRepository(ctx).findOne("recipes", { id: recipeId })) === null) {
    // services/RecipesService.php:84 / :156
    throw new NotFoundError(RECIPE_NOT_FOUND);
  }
}
