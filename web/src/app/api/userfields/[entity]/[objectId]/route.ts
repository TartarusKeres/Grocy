// Owner WP: P3-02
// Legacy operations (reference/api-endpoints.md):
//   GET /api/userfields/{entity}/{objectId} -> GenericEntityApiController::GetUserfields (permissions: —)
//   PUT /api/userfields/{entity}/{objectId} -> GenericEntityApiController::SetUserfields (permissions: MASTER_DATA_EDIT)
// Stub created by P1-02: Not implemented (WP P3-02)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, PUT, OPTIONS } = stubApiRoute("P3-02", ["GET", "PUT"]);
