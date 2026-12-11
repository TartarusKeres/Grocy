// Owner WP: P1-05
// Legacy table `shopping_list` (last CREATE in migrations/0049.sql); columns: TABLE_SCHEMA.shopping_list in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const shopping_list: LegacyModel<"shopping_list"> = stubModel("shopping_list", "P1-05");
