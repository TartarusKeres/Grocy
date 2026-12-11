// Owner WP: P1-06
// Legacy table `batteries` (last CREATE in migrations/0013.sql); columns: TABLE_SCHEMA.batteries in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const batteries: LegacyModel<"batteries"> = stubModel("batteries", "P1-06");
