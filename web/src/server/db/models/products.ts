// Owner WP: P1-05
// Legacy table `products` (last CREATE in migrations/0207.sql); columns: TABLE_SCHEMA.products in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
import "server-only";

import type { LegacyModel } from "@/server/contracts";

import { addUniqueIndexes, checkIn, legacyModel, legacySchema } from "../schema";

const schema = legacySchema("products", {
  name: { type: String, required: true },
  description: String,
  product_group_id: Number,
  active: checkIn("active", [0, 1], { required: true }),
  location_id: { type: Number, required: true },
  shopping_location_id: Number,
  qu_id_purchase: { type: Number, required: true },
  qu_id_stock: { type: Number, required: true },
  min_stock_amount: { type: Number, required: true },
  default_best_before_days: { type: Number, required: true },
  default_best_before_days_after_open: { type: Number, required: true },
  default_best_before_days_after_freezing: { type: Number, required: true },
  default_best_before_days_after_thawing: { type: Number, required: true },
  picture_file_name: String,
  enable_tare_weight_handling: { type: Number, required: true },
  tare_weight: { type: Number, required: true },
  not_check_stock_fulfillment_for_recipes: Number,
  parent_product_id: Number,
  calories: Number,
  cumulate_min_stock_amount_of_sub_products: Number,
  due_type: checkIn("due_type", [1, 2], { required: true }),
  quick_consume_amount: { type: Number, required: true },
  hide_on_stock_overview: checkIn("hide_on_stock_overview", [0, 1], { required: true }),
  default_stock_label_type: { type: Number, required: true },
  should_not_be_frozen: checkIn("should_not_be_frozen", [0, 1], { required: true }),
  treat_opened_as_out_of_stock: checkIn("treat_opened_as_out_of_stock", [0, 1], { required: true }),
  no_own_stock: checkIn("no_own_stock", [0, 1], { required: true }),
  default_consume_location_id: Number,
  move_on_open: checkIn("move_on_open", [0, 1], { required: true }),
  row_created_timestamp: String,
  qu_id_consume: Number,
  auto_reprint_stock_label: checkIn("auto_reprint_stock_label", [0, 1], { required: true }),
  quick_open_amount: { type: Number, required: true },
  qu_id_price: Number,
  disable_open: checkIn("disable_open", [0, 1], { required: true }),
  default_purchase_price_type: checkIn("default_purchase_price_type", [1, 2, 3], {
    required: true,
  }),
});
addUniqueIndexes(schema, "products");
// CREATE INDEX ix_products_performance1 ON products (parent_product_id)
schema.index({ parent_product_id: 1 }, { name: "ix_products_performance1" });
// CREATE INDEX ix_products_performance2 ON products (CASE WHEN parent_product_id IS NULL THEN id ELSE parent_product_id END, active):
// MongoDB has no expression indexes; `_id` is indexed anyway, so (parent_product_id, active) covers both branches
schema.index({ parent_product_id: 1, active: 1 }, { name: "ix_products_performance2" });

export const products: LegacyModel<"products"> = legacyModel("products", schema);
