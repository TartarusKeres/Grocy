// Owner WP: P1-06
// Legacy table `recipes_pos` (last CREATE in migrations/0045.sql); columns: TABLE_SCHEMA.recipes_pos in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("recipes_pos", {
  recipe_id: { type: Number, required: true },
  product_id: { type: Number, required: true },
  amount: { type: Number, required: true },
  note: String,
  qu_id: Number,
  only_check_single_unit_in_stock: { type: Number, required: true },
  ingredient_group: String,
  not_check_stock_fulfillment: { type: Number, required: true },
  row_created_timestamp: String,
  variable_amount: String,
  price_factor: { type: Number, required: true },
  round_up: checkIn("round_up", [0, 1], { required: true }),
});
addUniqueIndexes(schema, "recipes_pos");

export const recipes_pos: LegacyModel<"recipes_pos"> = legacyModel("recipes_pos", schema);
