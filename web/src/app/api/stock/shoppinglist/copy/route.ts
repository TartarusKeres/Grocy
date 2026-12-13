// Owner WP: P3-07 (merged into P2-09, ADR-011)
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/copy -> StockApiController::CopyShoppingList (permissions: SHOPPINGLIST_ITEMS_ADD)
import { apiResponse, apiRoute, genericError } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { copyShoppingList } from "@/server/services/shopping-list";
import {
  NO_VALID_LIST_ID,
  asGenericError,
  numericField,
} from "@/server/services/shopping-list/api";

/** Port of `StockApiController::CopyShoppingList`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_ADD,
    handler: async ({ ctx, body }) => {
      const listId = numericField(await body(), "list_id");
      if (listId === undefined) return genericError(NO_VALID_LIST_ID);
      const id = await asGenericError(() => copyShoppingList(ctx, listId));
      return apiResponse({ created_object_id: id });
    },
  },
});
