// Owner WP: P1-06
// Legacy table `meal_plan_sections` (last CREATE in migrations/0149.sql); columns: TABLE_SCHEMA.meal_plan_sections in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

// The internal section id -1 (name '') is seed data (P2-21), not defined here.
const schema = legacySchema("meal_plan_sections", {
  name: { type: String, required: true },
  sort_number: Number,
  row_created_timestamp: String,
  time_info: String,
});
addUniqueIndexes(schema, "meal_plan_sections");

export const meal_plan_sections: LegacyModel<"meal_plan_sections"> = legacyModel(
  "meal_plan_sections",
  schema,
);
