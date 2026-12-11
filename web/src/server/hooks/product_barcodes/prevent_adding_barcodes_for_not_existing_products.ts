// Owner WP: P2-04
// Legacy trigger `prevent_adding_barcodes_for_not_existing_products` on `product_barcodes`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER prevent_adding_barcodes_for_not_existing_products AFTER INSERT ON product_barcodes
// BEGIN
//   SELECT CASE WHEN((
//     SELECT 1
//     FROM products p
//     WHERE id = NEW.product_id
//   ) ISNULL) THEN RAISE(ABORT, 'product_id doesn''t reference a existing product') END;
// END

export const prevent_adding_barcodes_for_not_existing_products: TriggerHook<
  "product_barcodes",
  "INSERT"
> = stubHook(
  {
    name: "prevent_adding_barcodes_for_not_existing_products",
    table: "product_barcodes",
    timing: "AFTER",
    event: "INSERT",
  },
  "P2-04",
);
