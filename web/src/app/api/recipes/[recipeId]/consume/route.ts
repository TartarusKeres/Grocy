// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   POST /api/recipes/{recipeId}/consume -> RecipesApiController::ConsumeRecipe (permissions: STOCK_CONSUME)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { RECIPE_NOT_FOUND, consumeRecipe } from "@/server/services/recipes/operations";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/**
 * Port of `RecipesApiController::ConsumeRecipe`: 204, or 400 with the service's message
 * ("Recipe does not exist", stock errors).
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.STOCK_CONSUME,
    handler: async ({ ctx, params }) => {
      const recipeId = requirePathId(params.recipeId, RECIPE_NOT_FOUND);
      await asGenericError(() => consumeRecipe(ctx, recipeId));
      return emptyResponse(204);
    },
  },
});
