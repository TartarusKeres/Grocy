// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   POST /api/recipes/{recipeId}/copy -> RecipesApiController::CopyRecipe (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { RECIPE_NOT_FOUND, copyRecipe } from "@/server/services/recipes/operations";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/**
 * Port of `RecipesApiController::CopyRecipe`: `{ created_object_id }`, or 400 "Recipe does not
 * exist".
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    handler: async ({ ctx, params }) => {
      const recipeId = requirePathId(params.recipeId, RECIPE_NOT_FOUND);
      return apiResponse({
        created_object_id: await asGenericError(() => copyRecipe(ctx, recipeId)),
      });
    },
  },
});
