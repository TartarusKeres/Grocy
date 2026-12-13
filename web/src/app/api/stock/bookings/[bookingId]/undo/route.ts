// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/bookings/{bookingId}/undo -> StockApiController::UndoBooking (permissions: STOCK_EDIT)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { asGenericError } from "@/server/services/stock/api";
import { undoBooking } from "@/server/services/stock/bookings/undo";

/** Port of `StockApiController::UndoBooking`: 204, or 400 with the service's message. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.STOCK_EDIT,
    handler: async ({ ctx, params }) => {
      await asGenericError(() => undoBooking(ctx, params.bookingId ?? ""));
      return emptyResponse();
    },
  },
});
