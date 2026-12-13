// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/transactions/{transactionId} -> StockApiController::StockTransactions (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { asGenericError, getStockTransaction } from "@/server/services/stock/api";

/** Port of `StockApiController::StockTransactions`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) =>
      apiResponse(await asGenericError(() => getStockTransaction(ctx, params.transactionId ?? ""))),
  },
});
