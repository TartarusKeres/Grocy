// Owner WP: P1-05
// Legacy table `shopping_list` (last CREATE in migrations/0049.sql); columns: TABLE_SCHEMA.shopping_list in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("shopping_list", {
  product_id: Number,
  note: String,
  amount: { type: Number, required: true },
  row_created_timestamp: String,
  shopping_list_id: Number,
  done: Number,
  qu_id: Number,
});
addUniqueIndexes(schema, "shopping_list");

export const shopping_list: LegacyModel<"shopping_list"> = legacyModel("shopping_list", schema);
