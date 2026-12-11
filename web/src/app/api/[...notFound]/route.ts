// Owner WP: P1-08
// Fallback for unknown /api paths: legacy answers a JSON 404 (reference/api-endpoints.md).
// Stub created by P1-02: Not implemented (WP P1-08)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, PUT, DELETE, OPTIONS } = stubApiRoute("P1-08", [
  "GET",
  "POST",
  "PUT",
  "DELETE",
]);
