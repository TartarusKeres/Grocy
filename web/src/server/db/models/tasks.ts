// Owner WP: P1-06
// Legacy table `tasks` (last CREATE in migrations/0118.sql); columns: TABLE_SCHEMA.tasks in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const tasks: LegacyModel<"tasks"> = stubModel("tasks", "P1-06");
