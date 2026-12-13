// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/{productId}/locations -> StockApiController::ProductStockLocations (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { filterRows, phpFilterTrue, requirePathId } from "@/server/services/stock/api";
import { getProductStockLocations } from "@/server/services/stock/queries";

/** Port of `StockApiController::ProductStockLocations` (filterable). */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params, searchParams }) => {
      const productId = requirePathId(params.productId, "Product does not exist or is inactive");
      const rows = await getProductStockLocations(
        ctx,
        productId,
        phpFilterTrue(searchParams.get("include_sub_products")),
      );
      return apiResponse(filterRows(rows, searchParams, { view: "stock_current_locations" }));
    },
  },
});
