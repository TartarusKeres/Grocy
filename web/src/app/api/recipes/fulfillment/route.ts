// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   GET /api/recipes/fulfillment -> RecipesApiController::GetRecipeFulfillment (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getRecipesFulfillment } from "@/server/services/recipes/operations";
import { asGenericError, filterRows } from "@/server/services/stock/api";

/**
 * Port of `RecipesApiController::GetRecipeFulfillment` without `recipeId`: every `recipes_resolved`
 * row, filterable with the generic `query[]`/`order`/`limit`/`offset` parameters.
 */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, searchParams }) =>
      apiResponse(
        await asGenericError(async () =>
          filterRows(await getRecipesFulfillment(ctx), searchParams, { view: "recipes_resolved" }),
        ),
      ),
  },
});
