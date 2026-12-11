// Owner WP: P1-05
// Legacy table `stock_log` (last CREATE in migrations/0157.sql); columns: TABLE_SCHEMA.stock_log in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const stock_log: LegacyModel<"stock_log"> = stubModel("stock_log", "P1-05");
