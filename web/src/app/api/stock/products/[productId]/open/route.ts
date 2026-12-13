// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/{productId}/open -> StockApiController::OpenProduct (permissions: STOCK_OPEN)
import { apiRoute } from "@/server/api";
import { bookingByIdRoute } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::OpenProduct`: answers the stock_log rows of the transaction. */
export const { POST, OPTIONS } = apiRoute({ POST: bookingByIdRoute("open") });
