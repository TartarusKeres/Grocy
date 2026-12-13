// Owner WP: P3-04
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/entry/{entryId} -> StockApiController::StockEntry (permissions: —)
//   PUT /api/stock/entry/{entryId} -> StockApiController::EditStockEntry (permissions: STOCK_EDIT)
import { apiResponse, apiRoute } from "@/server/api";
import { HttpError, PERMISSION } from "@/server/contracts";
import {
  asGenericError,
  getStockTransaction,
  isIsoDate,
  pathId,
  phpIsNumeric,
} from "@/server/services/stock/api";
import { editStockEntry } from "@/server/services/stock/bookings/edit";
import { getStockEntry } from "@/server/services/stock/queries";

/** A numeric body value as legacy passes it on (`is_numeric`), else `null`. */
const numericOrNull = (value: unknown) => (phpIsNumeric(value) ? Number(value) : null);

/** A body value passed on unchanged (strings and numbers), else `null`. */
const scalarOrNull = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? value : null;

export const { GET, PUT, OPTIONS } = apiRoute({
  /** Port of `StockApiController::StockEntry`: the `stock` row, or `null`. */
  GET: {
    handler: async ({ ctx, params }) => {
      const id = pathId(params.entryId);
      return apiResponse(id === null ? null : await getStockEntry(ctx, id));
    },
  },
  /**
   * Port of `StockApiController::EditStockEntry`; answers the transaction's `stock_log` rows.
   * Deviations (decision `p3-04-stock-read-api`): a missing `open` is false and a missing
   * `purchased_date` null (legacy: 500 TypeError / null), a non-numeric amount is 400.
   */
  PUT: {
    permission: PERMISSION.STOCK_EDIT,
    handler: async ({ ctx, params, body }) => {
      const requestBody = await body();
      return asGenericError(async () => {
        if (!("amount" in requestBody)) throw new HttpError(400, "An amount is required");
        if (!phpIsNumeric(requestBody.amount)) throw new HttpError(400, "An amount is required");
        const entryId = pathId(params.entryId);
        if (entryId === null) throw new HttpError(400, "Stock does not exist");
        const transactionId = await editStockEntry(ctx, entryId, {
          amount: Number(requestBody.amount),
          bestBeforeDate: isIsoDate(requestBody.best_before_date)
            ? requestBody.best_before_date
            : null,
          locationId: numericOrNull(requestBody.location_id),
          shoppingLocationId: numericOrNull(requestBody.shopping_location_id),
          price: numericOrNull(requestBody.price),
          open: requestBody.open,
          purchasedDate: scalarOrNull(requestBody.purchased_date),
          note: scalarOrNull(requestBody.note),
        });
        return apiResponse(await getStockTransaction(ctx, transactionId));
      });
    },
  },
});
