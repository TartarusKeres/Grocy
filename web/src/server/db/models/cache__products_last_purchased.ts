// Owner WP: P1-05
// Legacy table `cache__products_last_purchased` (last CREATE in migrations/0226.sql); columns: TABLE_SCHEMA.cache__products_last_purchased in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("cache__products_last_purchased", {
  product_id: Number,
  amount: Number,
  best_before_date: String,
  purchased_date: String,
  price: Number,
  location_id: Number,
  shopping_location_id: Number,
});
addUniqueIndexes(schema, "cache__products_last_purchased");

export const cache__products_last_purchased: LegacyModel<"cache__products_last_purchased"> =
  legacyModel("cache__products_last_purchased", schema);
