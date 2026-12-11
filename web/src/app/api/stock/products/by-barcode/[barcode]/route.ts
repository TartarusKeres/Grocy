// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/by-barcode/{barcode} -> StockApiController::ProductDetailsByBarcode (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-04)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-04", ["GET"]);
