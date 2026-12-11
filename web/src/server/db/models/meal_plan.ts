// Owner WP: P1-06
// Legacy table `meal_plan` (last CREATE in migrations/0096.sql); columns: TABLE_SCHEMA.meal_plan in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const meal_plan: LegacyModel<"meal_plan"> = stubModel("meal_plan", "P1-06");
