// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/products/{productId}/printlabel -> StockApiController::ProductPrintLabel (permissions: —)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-06", ["GET"]);
