// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   GET /api/chores -> ChoresApiController::Current (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getCurrent } from "@/server/services/chores";
import { filterRows } from "@/server/services/stock/api";

/** Port of `ChoresApiController::Current` (filterable). */
export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, searchParams }) =>
      apiResponse(filterRows(await getCurrent(ctx), searchParams, { view: "chores_current" })),
  },
});
