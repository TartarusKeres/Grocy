// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/{productId}/transfer -> StockApiController::TransferProduct (permissions: STOCK_TRANSFER)
import { apiRoute } from "@/server/api";
import { bookingByIdRoute } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::TransferProduct`: answers the stock_log rows of the transaction. */
export const { POST, OPTIONS } = apiRoute({ POST: bookingByIdRoute("transfer") });
