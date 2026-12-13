// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   POST /api/system/log-missing-localization -> SystemApiController::LogMissingLocalization (permissions: —)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { POST, OPTIONS } = stubApiRoute("P3-01", ["POST"]);
