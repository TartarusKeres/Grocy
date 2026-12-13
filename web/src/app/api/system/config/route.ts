// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/system/config -> SystemApiController::GetConfig (permissions: —)
import { apiResponse, apiRoute } from "@/server/api";
import { getExposedConfig } from "@/server/services/system";

export const { GET, OPTIONS } = apiRoute({
  GET: { handler: async ({ ctx }) => apiResponse(getExposedConfig(ctx)) },
});
