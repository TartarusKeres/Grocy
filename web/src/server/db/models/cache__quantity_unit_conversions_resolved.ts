// Owner WP: P1-05
// Legacy table `cache__quantity_unit_conversions_resolved` (last CREATE in migrations/0225.sql); columns: TABLE_SCHEMA.cache__quantity_unit_conversions_resolved in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("cache__quantity_unit_conversions_resolved", {
  product_id: Number,
  from_qu_id: Number,
  from_qu_name: String,
  from_qu_name_plural: String,
  to_qu_id: Number,
  to_qu_name: String,
  to_qu_name_plural: String,
  factor: String,
  path: String,
});
addUniqueIndexes(schema, "cache__quantity_unit_conversions_resolved");
// CREATE INDEX ix_cache__quantity_unit_conversions_resolved_performance1 ON cache__quantity_unit_conversions_resolved (product_id, from_qu_id, to_qu_id)
schema.index(
  { product_id: 1, from_qu_id: 1, to_qu_id: 1 },
  { name: "ix_cache__quantity_unit_conversions_resolved_performance1" },
);

export const cache__quantity_unit_conversions_resolved: LegacyModel<"cache__quantity_unit_conversions_resolved"> =
  legacyModel("cache__quantity_unit_conversions_resolved", schema);
