// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/{productId} -> StockApiController::ProductDetails (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { asGenericError, requirePathId } from "@/server/services/stock/api";
import { getProductDetails } from "@/server/services/stock/queries";

/** Port of `StockApiController::ProductDetails`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) => {
      const productId = requirePathId(params.productId, "Product does not exist or is inactive");
      return apiResponse(await asGenericError(() => getProductDetails(ctx, productId)));
    },
  },
});
