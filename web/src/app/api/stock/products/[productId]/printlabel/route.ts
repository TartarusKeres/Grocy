// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/{productId}/printlabel -> StockApiController::ProductPrintLabel (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-06)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-06", ["GET"]);
