// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/db-changed-time -> SystemApiController::GetDbChangedTime (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getDbChangedTime } from "@/server/db/changed-time";

export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx }) => {
      return apiResponse({ changed_time: await getDbChangedTime(ctx.database, ctx.clock) });
    },
  },
});
