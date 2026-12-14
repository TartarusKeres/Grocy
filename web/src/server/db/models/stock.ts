// Owner WP: P1-05
// Legacy table `stock` (last CREATE in migrations/0049.sql); columns: TABLE_SCHEMA.stock in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("stock", {
  product_id: { type: Number, required: true },
  amount: { type: Number, required: true },
  best_before_date: String,
  purchased_date: String,
  stock_id: { type: String, required: true },
  price: Number,
  open: checkIn("open", [0, 1], { required: true }),
  opened_date: String,
  row_created_timestamp: String,
  location_id: Number,
  shopping_location_id: Number,
  note: String,
});
addUniqueIndexes(schema, "stock");
// CREATE INDEX ix_stock_performance1 ON stock (product_id, open, best_before_date, amount)
schema.index(
  { product_id: 1, open: 1, best_before_date: 1, amount: 1 },
  { name: "ix_stock_performance1" },
);

// FIX-003 (no legacy counterpart): compaction and undo look entries up by stock_id.
schema.index({ stock_id: 1 }, { name: "ix_stock_stock_id" });

export const stock: LegacyModel<"stock"> = legacyModel("stock", schema);
