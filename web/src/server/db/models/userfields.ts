// Owner WP: P1-06
// Legacy table `userfields` (last CREATE in migrations/0066.sql); columns: TABLE_SCHEMA.userfields in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const userfields: LegacyModel<"userfields"> = stubModel("userfields", "P1-06");
