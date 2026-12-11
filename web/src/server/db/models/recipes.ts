// Owner WP: P1-06
// Legacy table `recipes` (last CREATE in migrations/0025.sql); columns: TABLE_SCHEMA.recipes in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const recipes: LegacyModel<"recipes"> = stubModel("recipes", "P1-06");
