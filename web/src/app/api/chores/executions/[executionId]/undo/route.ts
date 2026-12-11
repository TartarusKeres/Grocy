// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/executions/{executionId}/undo -> ChoresApiController::UndoChoreExecution (permissions: CHORE_UNDO_EXECUTION)
// Stub created by P1-02: Not implemented (WP P3-09)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-09", ["POST"]);
