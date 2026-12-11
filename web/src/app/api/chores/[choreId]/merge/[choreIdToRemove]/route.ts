// Owner WP: P3-09
// Legacy operations (reference/api-endpoints.md):
//   POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove} -> ChoresApiController::MergeChores (permissions: MASTER_DATA_EDIT)
// Stub created by P1-02: Not implemented (WP P3-09)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-09", ["POST"]);
