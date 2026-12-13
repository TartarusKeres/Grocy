// Owner WP: P2-04
// Legacy trigger `prevent_adding_barcodes_for_not_existing_products` on `product_barcodes`: AFTER INSERT, fire order 1, RAISE(ABORT) (final definition in migrations/0254.sql).
import "server-only";

import { ConstraintError, type TriggerHook } from "@/server/contracts";
import { sqlFilterValue } from "@/server/services/quantity-units";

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
> = {
  name: "prevent_adding_barcodes_for_not_existing_products",
  table: "product_barcodes",
  timing: "AFTER",
  event: "INSERT",
  async run(ctx, NEW) {
    if ((await ctx.repository.count("products", { id: sqlFilterValue(NEW.product_id) })) === 0) {
      throw new ConstraintError("product_id doesn't reference a existing product");
    }
  },
};
