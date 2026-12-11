// Owner WP: P3-08
// Legacy operations (reference/api-endpoints.md):
//   POST /api/recipes/{recipeId}/consume -> RecipesApiController::ConsumeRecipe (permissions: STOCK_CONSUME)
// Stub created by P1-02: Not implemented (WP P3-08)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-08", ["POST"]);
