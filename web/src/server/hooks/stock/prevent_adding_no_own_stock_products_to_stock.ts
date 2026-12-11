// Owner WP: P2-05
// Legacy trigger `prevent_adding_no_own_stock_products_to_stock` on `stock`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-05)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_adding_no_own_stock_products_to_stock AFTER INSERT ON stock
// BEGIN
//   SELECT CASE WHEN((
//     SELECT 1
//     FROM products p
//     WHERE id = NEW.product_id
//       AND no_own_stock = 1
//   ) NOTNULL) THEN RAISE(ABORT, 'no_own_stock = 1 products can''t be added to stock') END;
// END

export const prevent_adding_no_own_stock_products_to_stock: TriggerHook<"stock", "INSERT"> =
  stubHook(
    {
      name: "prevent_adding_no_own_stock_products_to_stock",
      table: "stock",
      timing: "AFTER",
      event: "INSERT",
    },
    "P2-05",
  );
