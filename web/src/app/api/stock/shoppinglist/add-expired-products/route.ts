// Owner WP: P3-07 (merged into P2-09, ADR-011)
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/add-expired-products -> StockApiController::AddExpiredProductsToShoppingList (permissions: SHOPPINGLIST_ITEMS_ADD)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { addExpiredProductsToShoppingList } from "@/server/services/shopping-list";
import { asGenericError, numericField } from "@/server/services/shopping-list/api";

/** Port of `StockApiController::AddExpiredProductsToShoppingList`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_ADD,
    handler: async ({ ctx, body }) => {
      const listId = numericField(await body(), "list_id") ?? 1;
      await asGenericError(() => addExpiredProductsToShoppingList(ctx, listId));
      return emptyResponse();
    },
  },
});
