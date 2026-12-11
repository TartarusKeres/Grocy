// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   PUT /api/users/{userId} -> UsersApiController::EditUser (permissions: USERS_EDIT, USERS_EDIT_SELF)
//   DELETE /api/users/{userId} -> UsersApiController::DeleteUser (permissions: USERS_EDIT)
// Stub created by P1-02: Not implemented (WP P3-03)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { PUT, DELETE, OPTIONS } = stubApiRoute("P3-03", ["PUT", "DELETE"]);
