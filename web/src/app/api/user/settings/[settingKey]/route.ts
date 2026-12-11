// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/user/settings/{settingKey} -> UsersApiController::GetUserSetting (permissions: —)
//   PUT /api/user/settings/{settingKey} -> UsersApiController::SetUserSetting (permissions: —)
//   DELETE /api/user/settings/{settingKey} -> UsersApiController::DeleteUserSetting (permissions: —)
// Stub created by P1-02: Not implemented (WP P3-03)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, PUT, DELETE, OPTIONS } = stubApiRoute("P3-03", ["GET", "PUT", "DELETE"]);
