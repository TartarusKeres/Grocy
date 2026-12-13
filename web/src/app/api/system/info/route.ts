// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/info -> SystemApiController::GetSystemInfo (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getSystemInfo } from "@/server/services/system";

export const { GET, OPTIONS } = apiRoute({
  GET: {
    handler: async ({ ctx, request }) =>
      apiResponse(await getSystemInfo(ctx, request.headers.get("user-agent"))),
  },
});
