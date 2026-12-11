// Owner WP: P3-07
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/shoppinglist/add-overdue-products -> StockApiController::AddOverdueProductsToShoppingList (permissions: SHOPPINGLIST_ITEMS_ADD)
// Stub created by P1-02: Not implemented (WP P3-07)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-07", ["POST"]);
