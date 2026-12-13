// Owner WP: P1-05
// Legacy table `quantity_unit_conversions` (last CREATE in migrations/0082.sql); columns: TABLE_SCHEMA.quantity_unit_conversions in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("quantity_unit_conversions", {
  from_qu_id: { type: Number, required: true },
  to_qu_id: { type: Number, required: true },
  factor: { type: Number, required: true },
  product_id: Number,
  row_created_timestamp: String,
});
addUniqueIndexes(schema, "quantity_unit_conversions");

export const quantity_unit_conversions: LegacyModel<"quantity_unit_conversions"> = legacyModel(
  "quantity_unit_conversions",
  schema,
);
