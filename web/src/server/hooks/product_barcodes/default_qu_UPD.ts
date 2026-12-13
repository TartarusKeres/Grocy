// Owner WP: P2-04
// Legacy trigger `default_qu_UPD` on `product_barcodes`: AFTER UPDATE, fire order 1 (final definition in migrations/0170.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { isNullOrZero } from "@/server/services/products";
import { sqlFilterValue } from "@/server/services/quantity-units";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER default_qu_UPD AFTER UPDATE ON product_barcodes
// BEGIN
//   UPDATE product_barcodes
//   SET qu_id = (SELECT qu_id_stock FROM products WHERE id = product_barcodes.product_id)
//   WHERE id = NEW.id
//     AND IFNULL(qu_id, 0) = 0;
// END

export const default_qu_UPD: TriggerHook<"product_barcodes", "UPDATE"> = {
  name: "default_qu_UPD",
  table: "product_barcodes",
  timing: "AFTER",
  event: "UPDATE",
  async run(ctx, NEW) {
    const barcode = await ctx.repository.findById("product_barcodes", NEW.id);
    if (!barcode || !isNullOrZero(barcode.qu_id)) return;
    // (SELECT qu_id_stock FROM products WHERE id = product_barcodes.product_id): NULL if none
    const product = await ctx.repository.findOne("products", {
      id: sqlFilterValue(barcode.product_id),
    });
    await ctx.repository.update(
      "product_barcodes",
      { id: NEW.id },
      { qu_id: product ? product.qu_id_stock : null },
    );
  },
};
