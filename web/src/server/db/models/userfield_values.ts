// Owner WP: P1-06
// Legacy table `userfield_values` (last CREATE in migrations/0178.sql); columns: TABLE_SCHEMA.userfield_values in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const userfield_values: LegacyModel<"userfield_values"> = stubModel(
  "userfield_values",
  "P1-06",
);
