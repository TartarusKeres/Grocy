// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/{choreId}/execute -> ChoresApiController::TrackChoreExecution (permissions: CHORE_TRACK_EXECUTION)
import { apiResponse, apiRoute } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { trackChore } from "@/server/services/chores";
import { getChoreExecution, trackChoreInput } from "@/server/services/chores/api";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/**
 * Port of `ChoresApiController::TrackChoreExecution`: returns the new `chores_log` row. A missing
 * permission answers 403 (legacy: 400, decision `p3-09-chores-api`).
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.CHORE_TRACK_EXECUTION,
    handler: async ({ ctx, params, body }) => {
      const choreId = requirePathId(params.choreId, "Chore does not exist");
      const input = trackChoreInput(ctx, await body());
      const id = await asGenericError(() => trackChore(ctx, choreId, input));
      return apiResponse(await getChoreExecution(ctx, id));
    },
  },
});
