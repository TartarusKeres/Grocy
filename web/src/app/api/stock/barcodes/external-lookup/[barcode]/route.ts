// Owner WP: P3-06
// Legacy operations (reference/api-endpoints.md):
//   GET /api/stock/barcodes/external-lookup/{barcode} -> StockApiController::ExternalBarcodeLookup (permissions: MASTER_DATA_EDIT)
import { apiResponse, apiRoute, genericError } from "@/server/api";
import { HttpError, PERMISSION } from "@/server/contracts";
import { externalBarcodeLookup } from "@/server/services/barcode-lookup";

/** Port of `StockApiController::ExternalBarcodeLookup`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    permission: PERMISSION.MASTER_DATA_EDIT,
    handler: async ({ ctx, params, searchParams }) => {
      // Legacy: `add === 'true' || add === 1`; query values are strings, so only "true" adds.
      const add = searchParams.get("add") === "true";
      try {
        return apiResponse(await externalBarcodeLookup(ctx, params.barcode ?? "", add));
      } catch (error) {
        if (error instanceof HttpError) throw error;
        // Legacy catches every exception (plugins and network errors included) as
        // GenericErrorResponse (400 `{"error_message"}`).
        if (error instanceof Error) return genericError(error.message);
        throw error;
      }
    },
  },
});
