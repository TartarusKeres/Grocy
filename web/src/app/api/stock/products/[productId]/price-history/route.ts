// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/{productId}/price-history -> StockApiController::ProductPriceHistory (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { asGenericError, requirePathId } from "@/server/services/stock/api";
import { getProductPriceHistory } from "@/server/services/stock/history";

/** Port of `StockApiController::ProductPriceHistory`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) => {
      const productId = requirePathId(params.productId, "Product does not exist or is inactive");
      return apiResponse(await asGenericError(() => getProductPriceHistory(ctx, productId)));
    },
  },
});
