// Owner WP: P1-06
// Legacy table `chores` (last CREATE in migrations/0035.sql(rename)); columns: TABLE_SCHEMA.chores in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const chores: LegacyModel<"chores"> = stubModel("chores", "P1-06");
