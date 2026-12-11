// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   GET /api/recipes/{recipeId}/fulfillment -> RecipesApiController::GetRecipeFulfillment (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-08)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-08", ["GET"]);
