// Owner WP: P1-06
// Legacy table `meal_plan` (last CREATE in migrations/0096.sql); columns: TABLE_SCHEMA.meal_plan in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("meal_plan", {
  day: { type: String, required: true },
  type: { type: String },
  recipe_id: Number,
  recipe_servings: Number,
  note: String,
  product_id: Number,
  product_amount: Number,
  product_qu_id: Number,
  row_created_timestamp: String,
  done: checkIn("done", [0, 1], { required: true }),
  // References meal_plan_sections; -1 is the internal default section (seeded by P2-21)
  section_id: { type: Number, required: true },
});
addUniqueIndexes(schema, "meal_plan");

export const meal_plan: LegacyModel<"meal_plan"> = legacyModel("meal_plan", schema);
