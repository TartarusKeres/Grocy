// Owner WP: P1-06
// Legacy table `recipes_pos` (last CREATE in migrations/0045.sql); columns: TABLE_SCHEMA.recipes_pos in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const recipes_pos: LegacyModel<"recipes_pos"> = stubModel("recipes_pos", "P1-06");
