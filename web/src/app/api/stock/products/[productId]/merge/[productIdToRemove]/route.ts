// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/{productIdToKeep}/merge/{productIdToRemove} -> StockApiController::MergeProducts (permissions: STOCK_EDIT)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { mergeProducts } from "@/server/services/products";
import { asGenericError } from "@/server/services/stock/api";
import { validIntPathIds } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::MergeProducts` (`{productId}` is legacy `{productIdToKeep}`). */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.STOCK_EDIT,
    handler: async ({ ctx, params }) => {
      const [keep, remove] = validIntPathIds(
        [params.productId, params.productIdToRemove],
        "Provided {productIdToKeep} or {productIdToRemove} is not a valid integer",
      );
      await asGenericError(() => mergeProducts(ctx, keep!, remove!));
      return emptyResponse();
    },
  },
});
