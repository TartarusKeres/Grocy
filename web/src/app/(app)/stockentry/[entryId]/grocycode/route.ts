// Owner WP: P2-19b
// Legacy route (reference/ui-routes.md):
//   GET /stockentry/{entryId}/grocycode -> StockController::StockEntryGrocycodeImage
import { getPageRequestContext } from "@/server/auth";
import { NotFoundError } from "@/server/contracts";
import { getStockEntryGrocycode, serveGrocycodeImage } from "@/server/services/grocycode-images";

/**
 * Port of `StockController::StockEntryGrocycodeImage` (P2-19b): `grcy:p:<product_id>:<stock_id>`
 * as PNG, `?size=`, `?download=`. Unknown entries answer 404 (decision `p2-19b-grocycode-images`).
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/stockentry/[entryId]/grocycode">,
): Promise<Response> {
  const ctx = await getPageRequestContext();
  const { entryId } = await params;
  try {
    const code = await getStockEntryGrocycode(ctx, entryId);
    return serveGrocycodeImage(ctx, code, new URL(request.url));
  } catch (error) {
    if (error instanceof NotFoundError) return new Response(error.message, { status: 404 });
    throw error;
  }
}
