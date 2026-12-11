// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/users -> UsersApiController::GetUsers (permissions: USERS_READ)
//   POST /api/users -> UsersApiController::CreateUser (permissions: USERS_CREATE)
// Stub created by P1-02: Not implemented (WP P3-03)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, OPTIONS } = stubApiRoute("P3-03", ["GET", "POST"]);
