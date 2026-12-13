// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/executions/calculate-next-assignments -> ChoresApiController::CalculateNextExecutionAssignments (permissions: —)
import { apiRoute, emptyResponse } from "@/server/api";
import { calculateNextExecutionAssignment } from "@/server/services/chores";
import { allChoreIds, calculateAssignmentsChoreId } from "@/server/services/chores/api";
import { asGenericError } from "@/server/services/stock/api";

/**
 * Port of `ChoresApiController::CalculateNextExecutionAssignments`: one chore (`chore_id`) or all.
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    handler: async ({ ctx, body }) => {
      const choreId = calculateAssignmentsChoreId(await body());
      await asGenericError(async () => {
        const ids = choreId === null ? await allChoreIds(ctx) : [choreId];
        for (const id of ids) await calculateNextExecutionAssignment(ctx, id);
      });
      return emptyResponse();
    },
  },
});
