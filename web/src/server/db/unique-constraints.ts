// Owner WP: P1-04
import "server-only";

import type { TableName } from "@/server/contracts";

/**
 * The legacy `UNIQUE` constraints and unique indexes besides the primary key, taken from the
 * final SQLite schema (`PRAGMA index_list` / `index_xinfo` on a fixture DB). All use the BINARY
 * collation (case-sensitive). The redundant `UNIQUE` on `id` that most tables declare is left out.
 *
 * SQLite semantics the repository reproduces: a row conflicts only when **every** column of the
 * constraint is non-NULL and equal (`''` is a value, NULL is not); `INSERT OR REPLACE` removes
 * conflicting rows. P1-05/P1-06 mirror these as unique indexes (partial on non-null values).
 */
export const UNIQUE_CONSTRAINTS: { readonly [T in TableName]: readonly (readonly string[])[] } = {
  api_keys: [["api_key"]],
  batteries: [["name"]],
  battery_charge_cycles: [],
  cache__products_average_price: [["product_id"]],
  cache__products_last_purchased: [["product_id"]],
  cache__quantity_unit_conversions_resolved: [],
  chores: [["name"]],
  chores_log: [],
  equipment: [["name"]],
  locations: [["name"]],
  meal_plan: [],
  meal_plan_sections: [["name"]],
  permission_hierarchy: [["name"]],
  // CREATE UNIQUE INDEX ix_product_barcodes ON product_barcodes (barcode)
  product_barcodes: [["barcode"]],
  product_groups: [["name"]],
  products: [["name"]],
  quantity_unit_conversions: [],
  quantity_units: [["name"]],
  recipes: [],
  recipes_nestings: [["recipe_id", "includes_recipe_id"]],
  recipes_pos: [],
  sessions: [["token_hash"]],
  shopping_list: [],
  shopping_lists: [["name"]],
  shopping_locations: [["name"]],
  stock: [],
  stock_log: [],
  task_categories: [["name"]],
  tasks: [],
  user_permissions: [["user_id", "permission_id"]],
  user_settings: [["user_id", "key"]],
  userentities: [["name"]],
  userfield_values: [["field_id", "object_id"]],
  userfields: [["entity", "name"]],
  userobjects: [],
  users: [["username"]],
};
