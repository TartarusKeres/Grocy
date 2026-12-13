// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/users/{userId}/permissions -> UsersApiController::ListPermissions (permissions: ADMIN)
//   POST /api/users/{userId}/permissions -> UsersApiController::AddPermission (permissions: ADMIN)
//   PUT /api/users/{userId}/permissions -> UsersApiController::SetPermissions (permissions: ADMIN)
// Merged into P2-01 (ADR-011).
import { apiResponse, apiRoute, emptyResponse } from "@/server/api";
import { PERMISSION } from "@/server/contracts";
import {
  addUserPermission,
  listUserPermissions,
  setUserPermissions,
} from "@/server/services/users";
import {
  asGenericError,
  parseAddPermissionBody,
  parseSetPermissionsBody,
  parseUserId,
} from "@/server/services/users/api";

export const { GET, POST, PUT, OPTIONS } = apiRoute({
  GET: {
    permission: PERMISSION.ADMIN,
    handler: async ({ ctx, params }) =>
      apiResponse(await listUserPermissions(ctx, parseUserId(params.userId))),
  },
  POST: {
    permission: PERMISSION.ADMIN,
    handler: async ({ ctx, params, body }) => {
      const userId = parseUserId(params.userId);
      const permissionId = parseAddPermissionBody(await body());
      await asGenericError(() => addUserPermission(ctx, userId, permissionId));
      return emptyResponse();
    },
  },
  PUT: {
    permission: PERMISSION.ADMIN,
    handler: async ({ ctx, params, body }) => {
      const userId = parseUserId(params.userId);
      const permissionIds = parseSetPermissionsBody(await body());
      await asGenericError(() => setUserPermissions(ctx, userId, permissionIds));
      return emptyResponse();
    },
  },
});
