// Owner WP: P2-19b
// Legacy route (reference/ui-routes.md):
//   GET /chore/{choreId}/grocycode -> ChoresController::ChoreGrocycodeImage
import { choreGrocycode } from "@/lib/grocycode";
import { getPageRequestContext } from "@/server/auth";
import { serveGrocycodeImage } from "@/server/services/grocycode-images";

/** Port of `ChoresController::ChoreGrocycodeImage` (P2-19b): the grocycode PNG, `?size=`, `?download=`. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/chore/[choreId]/grocycode">,
): Promise<Response> {
  const ctx = await getPageRequestContext();
  const { choreId } = await params;
  return serveGrocycodeImage(ctx, choreGrocycode(choreId), new URL(request.url));
}
