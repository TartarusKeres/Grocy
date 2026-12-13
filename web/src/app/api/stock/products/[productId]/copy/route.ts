// Owner WP: P3-05
// Legacy operations (reference/api-endpoints.md):
//   POST /api/stock/products/{productId}/copy -> StockApiController::CopyProduct (permissions: STOCK_EDIT)
import { apiResponse, apiRoute } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { copyProduct } from "@/server/services/products";
import { asGenericError } from "@/server/services/stock/api";
import { validIntPathIds } from "@/server/services/stock/bookings-api";

/** Port of `StockApiController::CopyProduct`: `{"created_object_id": <new id>}`. */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.STOCK_EDIT,
    handler: async ({ ctx, params }) => {
      const [productId] = validIntPathIds(
        [params.productId],
        "Provided {productId} is not a valid integer",
      );
      return apiResponse({
        created_object_id: await asGenericError(() => copyProduct(ctx, productId!)),
      });
    },
  },
});
