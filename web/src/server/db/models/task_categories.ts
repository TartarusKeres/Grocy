// Owner WP: P1-06
// Legacy table `task_categories` (last CREATE in migrations/0036.sql); columns: TABLE_SCHEMA.task_categories in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const task_categories: LegacyModel<"task_categories"> = stubModel(
  "task_categories",
  "P1-06",
);
