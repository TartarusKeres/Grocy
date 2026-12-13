// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/userfields/{entity}/{objectId} -> GenericEntityApiController::GetUserfields (permissions: —)
//   PUT /api/userfields/{entity}/{objectId} -> GenericEntityApiController::SetUserfields (permissions: MASTER_DATA_EDIT)
// Dropped by ADR-011 (userfields). The route answers like any unknown API path.
import { notFoundRoute } from "@/server/api";

const { GET, PUT, OPTIONS } = notFoundRoute();

export { GET, OPTIONS, PUT };
