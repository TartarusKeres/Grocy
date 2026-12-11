// Owner WP: P2-05
// Legacy trigger `set_products_default_location_if_empty_stock` on `stock`: AFTER INSERT, fire order 2 (final definition in migrations/0095.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER set_products_default_location_if_empty_stock AFTER INSERT ON stock
// BEGIN
//   UPDATE stock
//   SET location_id = (SELECT location_id FROM products where id = product_id)
//   WHERE id = NEW.id
//     AND location_id IS NULL;
// END

export const set_products_default_location_if_empty_stock: TriggerHook<"stock", "INSERT"> =
  stubHook(
    {
      name: "set_products_default_location_if_empty_stock",
      table: "stock",
      timing: "AFTER",
      event: "INSERT",
    },
    "P2-05",
  );
