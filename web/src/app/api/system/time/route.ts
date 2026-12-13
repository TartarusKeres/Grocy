// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/time -> SystemApiController::GetSystemTime (permissions: —)
import { apiResponse, apiRoute, genericError } from "@/server/api";
import { GrocyError } from "@/server/contracts";
import { getSystemTime, parseTimeOffset } from "@/server/services/system";

export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, searchParams }) => {
      try {
        const offset = parseTimeOffset(searchParams.get("offset"));
        return apiResponse(getSystemTime(ctx, offset));
      } catch (error) {
        if (error instanceof GrocyError) return genericError(error.message);
        throw error;
      }
    },
  },
});
