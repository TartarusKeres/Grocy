// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock -> StockApiController::CurrentStock (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getCurrentStock } from "@/server/services/stock/queries";

/** Port of `StockApiController::CurrentStock`. */
export const { GET, OPTIONS } = apiRoute({
  GET: { handler: async ({ ctx }) => apiResponse(await getCurrentStock(ctx)) },
});
