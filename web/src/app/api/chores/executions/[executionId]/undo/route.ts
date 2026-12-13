// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/executions/{executionId}/undo -> ChoresApiController::UndoChoreExecution (permissions: CHORE_UNDO_EXECUTION)
import { apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import { undoChoreExecution } from "@/server/services/chores";
import { asGenericError, requirePathId } from "@/server/services/stock/api";

/**
 * Port of `ChoresApiController::UndoChoreExecution`. A missing permission answers 403 (legacy:
 * 400, decision `p3-09-chores-api`).
 */
export const { POST, OPTIONS } = apiRoute({
  POST: {
    permission: PERMISSION.CHORE_UNDO_EXECUTION,
    handler: async ({ ctx, params }) => {
      const executionId = requirePathId(
        params.executionId,
        "Execution does not exist or was already undone",
      );
      await asGenericError(() => undoChoreExecution(ctx, executionId));
      return emptyResponse();
    },
  },
});
