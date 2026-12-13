// Owner WP: P2-19b
// Legacy route (reference/ui-routes.md):
//   GET /recipe/{recipeId}/grocycode -> RecipesController::RecipeGrocycodeImage
import { recipeGrocycode } from "@/lib/grocycode";
import { getPageRequestContext } from "@/server/auth";
import { serveGrocycodeImage } from "@/server/services/grocycode-images";

/** Port of `RecipesController::RecipeGrocycodeImage` (P2-19b): the grocycode PNG, `?size=`, `?download=`. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/recipe/[recipeId]/grocycode">,
): Promise<Response> {
  const ctx = await getPageRequestContext();
  const { recipeId } = await params;
  return serveGrocycodeImage(ctx, recipeGrocycode(recipeId), new URL(request.url));
}
