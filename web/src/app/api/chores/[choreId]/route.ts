// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   GET /api/chores/{choreId} -> ChoresApiController::ChoreDetails (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getChoreDetails } from "@/server/services/chores";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/** Port of `ChoresApiController::ChoreDetails`. */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) => {
      const choreId = requirePathId(params.choreId, "Chore does not exist");
      return apiResponse(await asGenericError(() => getChoreDetails(ctx, choreId)));
    },
  },
});
