// Owner WP: P1-06
// Legacy table `recipes_nestings` (last CREATE in migrations/0043.sql); columns: TABLE_SCHEMA.recipes_nestings in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("recipes_nestings", {
  recipe_id: { type: Number, required: true },
  includes_recipe_id: { type: Number, required: true },
  row_created_timestamp: String,
  servings: Number,
});
addUniqueIndexes(schema, "recipes_nestings");

export const recipes_nestings: LegacyModel<"recipes_nestings"> = legacyModel(
  "recipes_nestings",
  schema,
);
