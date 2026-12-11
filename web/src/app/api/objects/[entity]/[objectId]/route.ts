// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/objects/{entity}/{objectId} -> GenericEntityApiController::GetObject (permissions: —)
//   PUT /api/objects/{entity}/{objectId} -> GenericEntityApiController::EditObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD)
//   DELETE /api/objects/{entity}/{objectId} -> GenericEntityApiController::DeleteObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_DELETE)
// Stub created by P1-02: Not implemented (WP P3-02)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, PUT, DELETE, OPTIONS } = stubApiRoute("P3-02", ["GET", "PUT", "DELETE"]);
