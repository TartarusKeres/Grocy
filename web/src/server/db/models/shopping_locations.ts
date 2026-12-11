// Owner WP: P1-05
// Legacy table `shopping_locations` (last CREATE in migrations/0099.sql); columns: TABLE_SCHEMA.shopping_locations in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const shopping_locations: LegacyModel<"shopping_locations"> = stubModel(
  "shopping_locations",
  "P1-05",
);
