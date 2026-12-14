// Owner WP: P1-05
// Legacy table `stock_log` (last CREATE in migrations/0157.sql); columns: TABLE_SCHEMA.stock_log in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("stock_log", {
  product_id: { type: Number, required: true },
  amount: { type: Number, required: true },
  best_before_date: String,
  purchased_date: String,
  used_date: String,
  spoiled: { type: Number, required: true },
  stock_id: { type: String, required: true },
  transaction_type: { type: String, required: true },
  price: Number,
  undone: checkIn("undone", [0, 1], { required: true }),
  undone_timestamp: String,
  opened_date: String,
  location_id: Number,
  recipe_id: Number,
  correlation_id: String,
  transaction_id: String,
  stock_row_id: Number,
  shopping_location_id: Number,
  user_id: { type: Number, required: true },
  row_created_timestamp: String,
  note: String,
});
addUniqueIndexes(schema, "stock_log");
// CREATE INDEX ix_stock_log_performance1 ON stock_log (stock_id, transaction_type, amount)
schema.index(
  { stock_id: 1, transaction_type: 1, amount: 1 },
  { name: "ix_stock_log_performance1" },
);
// CREATE INDEX ix_stock_log_performance2 ON stock_log (product_id, best_before_date, purchased_date, transaction_type, stock_id, undone)
schema.index(
  {
    product_id: 1,
    best_before_date: 1,
    purchased_date: 1,
    transaction_type: 1,
    stock_id: 1,
    undone: 1,
  },
  { name: "ix_stock_log_performance2" },
);

// FIX-003 (no legacy counterpart): undo and the booking responses read a transaction's rows.
schema.index({ transaction_id: 1 }, { name: "ix_stock_log_transaction_id" });

export const stock_log: LegacyModel<"stock_log"> = legacyModel("stock_log", schema);
