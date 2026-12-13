// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/recipes/{recipeId}/printlabel -> RecipesApiController::RecipePrintLabel (permissions: —)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-06", ["GET"]);
