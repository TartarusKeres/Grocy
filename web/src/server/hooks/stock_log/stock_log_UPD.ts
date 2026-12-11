// Owner WP: P2-06
// Legacy trigger `stock_log_UPD` on `stock_log`: AFTER UPDATE, fire order 1 (final definition in migrations/0226.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER stock_log_UPD AFTER UPDATE ON stock_log
// BEGIN
//   -- Update products_average_price cache
//   INSERT OR REPLACE INTO cache__products_average_price
//     (product_id, price)
//   SELECT product_id, price
//   FROM products_average_price
//   WHERE product_id = NEW.product_id;
//
//   -- Update products_last_purchased cache
//   INSERT OR REPLACE INTO cache__products_last_purchased
//     (product_id, amount, best_before_date, purchased_date, price, location_id, shopping_location_id)
//   SELECT product_id, amount, best_before_date, purchased_date, price, location_id, shopping_location_id
//   FROM products_last_purchased
//   WHERE product_id = NEW.product_id;
// END

export const stock_log_UPD: TriggerHook<"stock_log", "UPDATE"> = stubHook(
  { name: "stock_log_UPD", table: "stock_log", timing: "AFTER", event: "UPDATE" },
  "P2-06",
);
