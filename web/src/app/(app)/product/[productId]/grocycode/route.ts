// Owner WP: P2-19b
// Legacy route (reference/ui-routes.md):
//   GET /product/{productId}/grocycode -> StockController::ProductGrocycodeImage
import { productGrocycode } from "@/lib/grocycode";
import { getPageRequestContext } from "@/server/auth";
import { serveGrocycodeImage } from "@/server/services/grocycode-images";

/** Port of `StockController::ProductGrocycodeImage` (P2-19b): the grocycode PNG, `?size=`, `?download=`. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/product/[productId]/grocycode">,
): Promise<Response> {
  const ctx = await getPageRequestContext();
  const { productId } = await params;
  return serveGrocycodeImage(ctx, productGrocycode(productId), new URL(request.url));
}
