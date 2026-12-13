// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/bookings/{bookingId} -> StockApiController::StockBooking (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { asGenericError, getStockBooking } from "@/server/services/stock/api";

/** Port of `StockApiController::StockBooking`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) =>
      apiResponse(await asGenericError(() => getStockBooking(ctx, params.bookingId))),
  },
});
