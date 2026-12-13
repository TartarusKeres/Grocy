// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/user/settings/{settingKey} -> UsersApiController::GetUserSetting (permissions: —)
//   PUT /api/user/settings/{settingKey} -> UsersApiController::SetUserSetting (permissions: —)
//   DELETE /api/user/settings/{settingKey} -> UsersApiController::DeleteUserSetting (permissions: —)
// Merged into P2-01 (ADR-011).
import { apiResponse, apiRoute, emptyResponse } from "@/server/api";
import { deleteUserSetting, getUserSetting, setUserSetting } from "@/server/services/users";
import { asGenericError, currentUserId, parseUserSettingBody } from "@/server/services/users/api";

export const { GET, PUT, DELETE, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, params }) =>
      apiResponse({
        value: await getUserSetting(ctx, currentUserId(ctx), params.settingKey ?? ""),
      }),
  },
  PUT: {
    handler: async ({ ctx, params, body }) => {
      const value = parseUserSettingBody(await body());
      await asGenericError(() =>
        setUserSetting(ctx, currentUserId(ctx), params.settingKey ?? "", value),
      );
      return emptyResponse();
    },
  },
  DELETE: {
    handler: async ({ ctx, params }) => {
      await deleteUserSetting(ctx, currentUserId(ctx), params.settingKey ?? "");
      return emptyResponse();
    },
  },
});
