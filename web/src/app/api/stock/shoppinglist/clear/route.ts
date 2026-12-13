// Owner WP: P3-07 (merged into P2-09, ADR-011)
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/clear -> StockApiController::ClearShoppingList (permissions: SHOPPINGLIST_ITEMS_DELETE)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { clearShoppingList } from "@/server/services/shopping-list";
import { asGenericError, booleanField, numericField } from "@/server/services/shopping-list/api";

/** Port of `StockApiController::ClearShoppingList`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_DELETE,
    handler: async ({ ctx, body }) => {
      const data = await body();
      const listId = numericField(data, "list_id") ?? 1;
      const doneOnly = booleanField(data, "done_only");
      await asGenericError(() => clearShoppingList(ctx, listId, doneOnly));
      return emptyResponse();
    },
  },
});
