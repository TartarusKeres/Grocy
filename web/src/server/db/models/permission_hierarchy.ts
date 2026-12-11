// Owner WP: P1-06
// Legacy table `permission_hierarchy` (last CREATE in migrations/0110.sql); columns: TABLE_SCHEMA.permission_hierarchy in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const permission_hierarchy: LegacyModel<"permission_hierarchy"> = stubModel(
  "permission_hierarchy",
  "P1-06",
);
