// Owner WP: P3-01
// Legacy operations (reference/api-endpoints.md):
//   GET /api/openapi/specification -> OpenApiController::DocumentationSpec (permissions: —)
// Dropped by ADR-011
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, OPTIONS } = stubApiRoute("P3-01", ["GET"]);
