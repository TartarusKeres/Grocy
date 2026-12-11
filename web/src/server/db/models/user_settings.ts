// Owner WP: P1-06
// Legacy table `user_settings` (last CREATE in migrations/0039.sql); columns: TABLE_SCHEMA.user_settings in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const user_settings: LegacyModel<"user_settings"> = stubModel("user_settings", "P1-06");
