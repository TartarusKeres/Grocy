// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/user/settings -> UsersApiController::GetUserSettings (permissions: —)
// Merged into P2-01 (ADR-011).
import { apiResponse, apiRoute } from "@/server/api";
import { getUserSettings } from "@/server/services/users";
import { currentUserId } from "@/server/services/users/api";

export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx }) => apiResponse(await getUserSettings(ctx, currentUserId(ctx))),
  },
});
