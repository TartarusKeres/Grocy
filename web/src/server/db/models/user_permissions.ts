// Owner WP: P1-06
// Legacy table `user_permissions` (last CREATE in migrations/0110.sql); columns: TABLE_SCHEMA.user_permissions in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const user_permissions: LegacyModel<"user_permissions"> = stubModel(
  "user_permissions",
  "P1-06",
);
