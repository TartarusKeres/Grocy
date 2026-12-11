// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/entry/{entryId} -> StockApiController::StockEntry (permissions: —)
//   PUT /api/stock/entry/{entryId} -> StockApiController::EditStockEntry (permissions: STOCK_EDIT)
// Stub created by P1-02: Not implemented (WP P3-04)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, PUT, OPTIONS } = stubApiRoute("P3-04", ["GET", "PUT"]);
