// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   GET /api/recipes/{recipeId}/fulfillment -> RecipesApiController::GetRecipeFulfillment (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { RECIPE_NOT_FOUND, getRecipeFulfillment } from "@/server/services/recipes/operations";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/**
 * Port of `RecipesApiController::GetRecipeFulfillment` with `recipeId`: the recipe's
 * `recipes_resolved` row; 400 "Recipe does not exist" for an unknown or non-numeric id.
 */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) => {
      const recipeId = requirePathId(params.recipeId, RECIPE_NOT_FOUND);
      return apiResponse(await asGenericError(() => getRecipeFulfillment(ctx, recipeId)));
    },
  },
});
