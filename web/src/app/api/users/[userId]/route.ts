// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   PUT /api/users/{userId} -> UsersApiController::EditUser (permissions: USERS_EDIT, USERS_EDIT_SELF)
//   DELETE /api/users/{userId} -> UsersApiController::DeleteUser (permissions: USERS_EDIT)
// Merged into P2-01 (ADR-011).
import { apiRoute, emptyResponse } from "@/server/api";
import { requirePermission } from "@/server/auth";
import { PERMISSION } from "@/server/contracts";
import { deleteUser, editUser } from "@/server/services/users";
import { asGenericError, parseEditUserBody, parseUserId } from "@/server/services/users/api";

export const { PUT, DELETE, OPTIONS } = apiRoute({
  PUT: {
    handler: async ({ ctx, params, body }) => {
      const userId = parseUserId(params.userId);
      // Legacy: editing yourself needs USERS_EDIT_SELF, anyone else USERS_EDIT.
      requirePermission(
        userId === ctx.user?.id ? PERMISSION.USERS_EDIT_SELF : PERMISSION.USERS_EDIT,
        ctx,
      );
      const input = parseEditUserBody(await body());
      await asGenericError(() => editUser(ctx, userId, input));
      return emptyResponse();
    },
  },
  DELETE: {
    permission: PERMISSION.USERS_EDIT,
    handler: async ({ ctx, params }) => {
      await asGenericError(() => deleteUser(ctx, parseUserId(params.userId)));
      return emptyResponse();
    },
  },
});
