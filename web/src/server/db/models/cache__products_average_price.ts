// Owner WP: P1-05
// Legacy table `cache__products_average_price` (last CREATE in migrations/0226.sql); columns: TABLE_SCHEMA.cache__products_average_price in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("cache__products_average_price", {
  product_id: Number,
  price: Number,
});
addUniqueIndexes(schema, "cache__products_average_price");

export const cache__products_average_price: LegacyModel<"cache__products_average_price"> =
  legacyModel("cache__products_average_price", schema);
