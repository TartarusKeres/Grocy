// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/localization-strings -> SystemApiController::GetLocalizationStrings (permissions: —)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-01", ["GET"]);
