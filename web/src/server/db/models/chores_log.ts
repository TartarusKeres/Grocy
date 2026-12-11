// Owner WP: P1-06
// Legacy table `chores_log` (last CREATE in migrations/0035.sql); columns: TABLE_SCHEMA.chores_log in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const chores_log: LegacyModel<"chores_log"> = stubModel("chores_log", "P1-06");
