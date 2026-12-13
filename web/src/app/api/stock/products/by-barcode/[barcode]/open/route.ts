// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/by-barcode/{barcode}/open -> StockApiController::OpenProductByBarcode (permissions: —)
import { apiRoute } from "@/server/api";
import { bookingByBarcodeRoute } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::OpenProductByBarcode`. */
export const { POST, OPTIONS } = apiRoute({ POST: bookingByBarcodeRoute("open") });
