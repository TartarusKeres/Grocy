// Owner WP: P2-11
import "server-only";

import {
  NotFoundError,
  type ReadModelQueryOptions,
  type RequestContext,
  type ViewRow,
} from "@/server/contracts";
import { getRecipesResolved } from "@/server/services/recipes/resolution";

import { RECIPE_NOT_FOUND, looseEquals } from "./shared";

/**
 * Fulfillment of every recipe: `recipes_resolved`, optionally filtered/sorted like the generic
 * query parameters (RecipesApiController::GetRecipeFulfillment without `recipeId`).
 */
export async function getRecipesFulfillment(
  ctx: RequestContext,
  options?: ReadModelQueryOptions<ViewRow<"recipes_resolved">>,
): Promise<ViewRow<"recipes_resolved">[]> {
  return getRecipesResolved(ctx, options);
}

/**
 * Fulfillment of one recipe: its `recipes_resolved` row (RecipesApiController::GetRecipeFulfillment
 * with `recipeId`). Throws "Recipe does not exist" (controllers/Api/RecipesApiController.php:58).
 */
export async function getRecipeFulfillment(
  ctx: RequestContext,
  recipeId: number,
): Promise<ViewRow<"recipes_resolved">> {
  const row = (await getRecipesResolved(ctx)).find((r) => looseEquals(r.recipe_id, recipeId));
  if (!row) throw new NotFoundError(RECIPE_NOT_FOUND);
  return row;
}
