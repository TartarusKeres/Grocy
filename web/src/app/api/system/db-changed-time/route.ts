// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/db-changed-time -> SystemApiController::GetDbChangedTime (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-01)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-01", ["GET"]);
