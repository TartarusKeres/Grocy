// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/by-barcode/{barcode} -> StockApiController::ProductDetailsByBarcode (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getProductIdFromBarcode } from "@/server/services/products";
import { asGenericError } from "@/server/services/stock/api";
import { getProductDetails } from "@/server/services/stock/queries";

/** Port of `StockApiController::ProductDetailsByBarcode` (grocycodes via P2-19a). */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) =>
      apiResponse(
        await asGenericError(async () =>
          getProductDetails(ctx, await getProductIdFromBarcode(ctx, params.barcode ?? "")),
        ),
      ),
  },
});
