// Owner WP: P1-08
// Fallback for unknown /api paths. Verify the legacy answer with the oracle: api-endpoints.md says
// JSON 404, notes/ALL__P0-03__contract-harness-ready.md says 200 with an empty body.
// Stub created by P1-02: Not implemented (WP P1-08)
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, PUT, DELETE, OPTIONS } = stubApiRoute("P1-08", [
  "GET",
  "POST",
  "PUT",
  "DELETE",
]);
