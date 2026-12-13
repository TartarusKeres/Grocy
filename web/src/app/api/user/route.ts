// Owner WP: P3-03
// Legacy operations (reference/api-endpoints.md):
//   GET /api/user -> UsersApiController::CurrentUser (permissions: —)
// Merged into P2-01 (ADR-011).
import { apiResponse, apiRoute } from "@/server/api";
import { getUsersAsDto } from "@/server/services/users";

export const { GET, OPTIONS } = apiRoute({
  GET: {
    // Legacy returns the LessQL result: an array holding the current user's `users_dto` row.
    handler: async ({ ctx }) =>
      apiResponse(await getUsersAsDto(ctx, { where: { id: ctx.user?.id ?? -1 } })),
  },
});
