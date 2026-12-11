// Owner WP: P1-05
// Legacy table `shopping_lists` (last CREATE in migrations/0062.sql); columns: TABLE_SCHEMA.shopping_lists in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-05)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const shopping_lists: LegacyModel<"shopping_lists"> = stubModel("shopping_lists", "P1-05");
