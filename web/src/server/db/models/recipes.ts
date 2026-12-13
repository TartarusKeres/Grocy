// Owner WP: P1-06
// Legacy table `recipes` (last CREATE in migrations/0025.sql); columns: TABLE_SCHEMA.recipes in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("recipes", {
  name: { type: String, required: true },
  description: String,
  row_created_timestamp: String,
  picture_file_name: String,
  base_servings: Number,
  desired_servings: Number,
  not_check_shoppinglist: { type: Number, required: true },
  type: { type: String },
  product_id: Number,
});
addUniqueIndexes(schema, "recipes");
// CREATE INDEX ix_recipes ON recipes (name, type)
schema.index({ name: 1, type: 1 }, { name: "ix_recipes" });

export const recipes: LegacyModel<"recipes"> = legacyModel("recipes", schema);
