// Owner WP: P3-10
// Legacy operations (reference/api-endpoints.md):
//   GET /api/batteries/{batteryId} -> BatteriesApiController::BatteryDetails (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-10)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-10", ["GET"]);
