// Owner WP: P3-07 (merged into P2-09, ADR-011)
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/add-product -> StockApiController::AddProductToShoppingList (permissions: SHOPPINGLIST_ITEMS_ADD)
import { apiRoute, emptyResponse, genericError } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { addProductToShoppingList } from "@/server/services/shopping-list";
import {
  NO_PRODUCT_ID,
  asGenericError,
  nonEmptyField,
  numericField,
} from "@/server/services/shopping-list/api";

/** Port of `StockApiController::AddProductToShoppingList`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.SHOPPINGLIST_ITEMS_ADD,
    handler: async ({ ctx, body }) => {
      const data = await body();
      const productId = numericField(data, "product_id");
      if (productId === undefined) return genericError(NO_PRODUCT_ID);
      const note = nonEmptyField(data, "note");
      await asGenericError(() =>
        addProductToShoppingList(ctx, {
          productId,
          amount: numericField(data, "product_amount") ?? 1,
          quId: nonEmptyField(data, "qu_id") ?? -1,
          note: note === undefined ? null : String(note),
          listId: numericField(data, "list_id") ?? 1,
        }),
      );
      return emptyResponse();
    },
  },
});
