// Owner WP: P2-04
// Legacy trigger `cascade_product_removal` on `products`: AFTER DELETE, fire order 2 (final definition in migrations/0207.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER cascade_product_removal AFTER DELETE ON products
// BEGIN
//   DELETE FROM stock
//   WHERE product_id = OLD.id;
//
//   DELETE FROM stock_log
//   WHERE product_id = OLD.id;
//
//   DELETE FROM product_barcodes
//   WHERE product_id = OLD.id;
//
//   DELETE FROM quantity_unit_conversions
//   WHERE product_id = OLD.id;
//
//   DELETE FROM recipes_pos
//   WHERE product_id = OLD.id;
//
//   UPDATE recipes
//   SET product_id = NULL
//   WHERE product_id = OLD.id;
//
//   DELETE FROM meal_plan
//   WHERE product_id = OLD.id
//     AND type = 'product';
//
//   DELETE FROM shopping_list
//   WHERE product_id = OLD.id;
//
//   DELETE FROM userfield_values
//   WHERE object_id = OLD.id
//     AND field_id IN (SELECT id FROM userfields WHERE entity = 'products');
// END

export const cascade_product_removal: TriggerHook<"products", "DELETE"> = stubHook(
  { name: "cascade_product_removal", table: "products", timing: "AFTER", event: "DELETE" },
  "P2-04",
);
