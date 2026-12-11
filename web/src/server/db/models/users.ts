// Owner WP: P1-06
// Legacy table `users` (last CREATE in migrations/0026.sql); columns: TABLE_SCHEMA.users in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const users: LegacyModel<"users"> = stubModel("users", "P1-06");
