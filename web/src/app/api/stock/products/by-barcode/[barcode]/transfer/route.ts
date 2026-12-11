// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/by-barcode/{barcode}/transfer -> StockApiController::TransferProductByBarcode (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-05)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-05", ["POST"]);
