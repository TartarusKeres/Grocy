// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/{productId}/open -> StockApiController::OpenProduct (permissions: STOCK_OPEN)
// Stub created by P1-02: Not implemented (WP P3-05)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-05", ["POST"]);
