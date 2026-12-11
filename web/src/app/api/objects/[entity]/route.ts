// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/objects/{entity} -> GenericEntityApiController::GetObjects (permissions: —)
//   POST /api/objects/{entity} -> GenericEntityApiController::AddObject (permissions: ADMIN, EQUIPMENT, MASTER_DATA_EDIT, RECIPES, RECIPES_MEALPLAN, SHOPPINGLIST_ITEMS_ADD)
// Stub created by P1-02: Not implemented (WP P3-02)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, OPTIONS } = stubApiRoute("P3-02", ["GET", "POST"]);
