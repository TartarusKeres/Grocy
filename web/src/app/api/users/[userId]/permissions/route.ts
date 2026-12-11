// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/users/{userId}/permissions -> UsersApiController::ListPermissions (permissions: ADMIN)
//   POST /api/users/{userId}/permissions -> UsersApiController::AddPermission (permissions: ADMIN)
//   PUT /api/users/{userId}/permissions -> UsersApiController::SetPermissions (permissions: ADMIN)
// Stub created by P1-02: Not implemented (WP P3-03)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, PUT, OPTIONS } = stubApiRoute("P3-03", ["GET", "POST", "PUT"]);
