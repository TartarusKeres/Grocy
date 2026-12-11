// Owner WP: P1-06
// Legacy table `meal_plan_sections` (last CREATE in migrations/0149.sql); columns: TABLE_SCHEMA.meal_plan_sections in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: Not implemented (WP P1-06)
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const meal_plan_sections: LegacyModel<"meal_plan_sections"> = stubModel(
  "meal_plan_sections",
  "P1-06",
);
