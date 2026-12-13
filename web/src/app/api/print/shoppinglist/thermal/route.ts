// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/print/shoppinglist/thermal -> PrintApiController::PrintShoppingListThermal (permissions: SHOPPINGLIST)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-06", ["GET"]);
