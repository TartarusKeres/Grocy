// Owner WP: P3-10
// Legacy operations (reference/api-endpoints.md):
//   POST /api/tasks/{taskId}/complete -> TasksApiController::MarkTaskAsCompleted (permissions: TASKS_MARK_COMPLETED)
// Stub created by P1-02: Not implemented (WP P3-10)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-10", ["POST"]);
