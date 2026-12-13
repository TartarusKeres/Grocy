// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/volatile -> StockApiController::CurrentVolatileStock (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { phpIsNumeric } from "@/server/services/stock/api";
import {
  getDueProducts,
  getExpiredProducts,
  getMissingProducts,
} from "@/server/services/stock/queries";

/** Port of `StockApiController::CurrentVolatileStock`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, searchParams }) => {
      // Legacy: `isset && !empty && is_numeric`, else 5 ("0" is empty in PHP).
      const param = searchParams.get("due_soon_days");
      const days =
        param !== null && param !== "" && param !== "0" && phpIsNumeric(param) ? Number(param) : 5;
      return apiResponse({
        due_products: await getDueProducts(ctx, days, true),
        overdue_products: await getDueProducts(ctx, -1),
        expired_products: await getExpiredProducts(ctx),
        missing_products: await getMissingProducts(ctx),
      });
    },
  },
});
