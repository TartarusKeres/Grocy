// Owner WP: P2-06
// Legacy trigger `set_products_default_location_if_empty_stock_log` on `stock_log`: AFTER INSERT, fire order 2 (final definition in migrations/0157.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER set_products_default_location_if_empty_stock_log AFTER INSERT ON stock_log
// BEGIN
//   UPDATE stock_log
//   SET location_id = (SELECT location_id FROM products where id = product_id)
//   WHERE id = NEW.id
//     AND location_id IS NULL;
// END

export const set_products_default_location_if_empty_stock_log: TriggerHook<"stock_log", "INSERT"> =
  stubHook(
    {
      name: "set_products_default_location_if_empty_stock_log",
      table: "stock_log",
      timing: "AFTER",
      event: "INSERT",
    },
    "P2-06",
  );
