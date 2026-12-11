// Owner WP: P1-06
// Legacy table `recipes_nestings` (last CREATE in migrations/0043.sql); columns: TABLE_SCHEMA.recipes_nestings in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const recipes_nestings: LegacyModel<"recipes_nestings"> = stubModel(
  "recipes_nestings",
  "P1-06",
);
