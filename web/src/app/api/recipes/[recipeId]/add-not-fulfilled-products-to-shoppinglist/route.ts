// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   POST /api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist -> RecipesApiController::AddNotFulfilledProductsToShoppingList (permissions: SHOPPINGLIST_ITEMS_ADD)
import { apiRoute, emptyResponse, genericError } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { addNotFulfilledProductsToShoppingList } from "@/server/services/recipes/operations";
import { pathId } from "@/server/services/stock/api";

/**
 * Port of `RecipesApiController::AddNotFulfilledProductsToShoppingList`: 204. Body
 * `{ excludedProductIds?: (number|string)[] }`; a missing, null or empty value excludes nothing.
 * An unknown or non-numeric recipe id is a no-op like legacy. Deviation (decision
 * `p3-08-recipes-api`): a non-array `excludedProductIds` answers 400 instead of legacy's 500.
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_ADD,
    handler: async ({ ctx, params, body }) => {
      const excluded = (await body()).excludedProductIds;
      // Legacy `$excludedProductIds == null` (a JSON null arrives as '' after sanitising).
      const none =
        excluded === undefined || excluded === null || excluded === "" || excluded === false;
      if (!none && !Array.isArray(excluded)) {
        return genericError("excludedProductIds must be an array");
      }
      const recipeId = pathId(params.recipeId);
      if (recipeId !== null) {
        await addNotFulfilledProductsToShoppingList(
          ctx,
          recipeId,
          none ? null : (excluded as unknown[]),
        );
      }
      return emptyResponse(204);
    },
  },
});
