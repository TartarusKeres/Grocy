// Owner WP: P3-07 (merged into P2-09, ADR-011)
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/remove-product -> StockApiController::RemoveProductFromShoppingList (permissions: SHOPPINGLIST_ITEMS_DELETE)
import { apiRoute, emptyResponse, genericError } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { removeProductFromShoppingList } from "@/server/services/shopping-list";
import { NO_PRODUCT_ID, asGenericError, numericField } from "@/server/services/shopping-list/api";

/** Port of `StockApiController::RemoveProductFromShoppingList`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_DELETE,
    handler: async ({ ctx, body }) => {
      const data = await body();
      const productId = numericField(data, "product_id");
      if (productId === undefined) return genericError(NO_PRODUCT_ID);
      const amount = numericField(data, "product_amount") ?? 1;
      const listId = numericField(data, "list_id") ?? 1;
      await asGenericError(() => removeProductFromShoppingList(ctx, productId, amount, listId));
      return emptyResponse();
    },
  },
});
