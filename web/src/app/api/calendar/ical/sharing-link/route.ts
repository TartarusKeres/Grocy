// Owner WP: P3-13
// Legacy operations (reference/api-endpoints.md):
//   GET /api/calendar/ical/sharing-link -> CalendarApiController::IcalSharingLink (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-13)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-13", ["GET"]);
