// Owner WP: P1-05
// Legacy table `product_barcodes` (last CREATE in migrations/0103.sql); columns: TABLE_SCHEMA.product_barcodes in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("product_barcodes", {
  product_id: { type: Number, required: true },
  barcode: { type: String, required: true },
  qu_id: Number,
  amount: Number,
  shopping_location_id: Number,
  last_price: Number,
  row_created_timestamp: String,
  note: String,
});
addUniqueIndexes(schema, "product_barcodes");

export const product_barcodes: LegacyModel<"product_barcodes"> = legacyModel(
  "product_barcodes",
  schema,
);
