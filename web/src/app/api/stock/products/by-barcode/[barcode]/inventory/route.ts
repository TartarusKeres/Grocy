// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/by-barcode/{barcode}/inventory -> StockApiController::InventoryProductByBarcode (permissions: —)
import { apiRoute } from "@/server/api";
import { bookingByBarcodeRoute } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::InventoryProductByBarcode`. */
export const { POST, OPTIONS } = apiRoute({ POST: bookingByBarcodeRoute("inventory") });
