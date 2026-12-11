// Owner WP: P1-05
// Legacy table `stock` (last CREATE in migrations/0049.sql); columns: TABLE_SCHEMA.stock in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const stock: LegacyModel<"stock"> = stubModel("stock", "P1-05");
