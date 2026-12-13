// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/locations/{locationId}/entries -> StockApiController::LocationStockEntries (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { asGenericError, filterRows, requirePathId } from "@/server/services/stock/api";
import { getLocationStockEntries } from "@/server/services/stock/queries";

/**
 * Port of `StockApiController::LocationStockEntries` (filterable). Deviation: an unknown location
 * answers 400 instead of legacy's uncaught 500 (decision `p3-04-stock-read-api`).
 */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params, searchParams }) => {
      const locationId = requirePathId(params.locationId, "Location does not exist");
      const rows = await asGenericError(() => getLocationStockEntries(ctx, locationId));
      return apiResponse(filterRows(rows, searchParams, { table: "stock" }));
    },
  },
});
