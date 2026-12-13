// Owner WP: P2-04
// Legacy view `products_view` (final definition in migrations/0261.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";

import { computeProductsView } from "@/server/services/products";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW products_view
// AS
// SELECT
//   p.*,
//   CASE WHEN (SELECT 1 FROM products WHERE parent_product_id = p.id) NOTNULL THEN 1 ELSE 0 END AS has_sub_products,
//   IFNULL(quc_purchase.factor, 1.0) AS qu_factor_purchase_to_stock,
//   IFNULL(quc_consume.factor, 1.0) AS qu_factor_consume_to_stock,
//   IFNULL(quc_price.factor, 1.0) AS qu_factor_price_to_stock,
//   bc.barcodes
// FROM products p
// LEFT JOIN cache__quantity_unit_conversions_resolved quc_purchase
//   ON p.id = quc_purchase.product_id
//   AND p.qu_id_purchase = quc_purchase.from_qu_id
//   AND p.qu_id_stock = quc_purchase.to_qu_id
// LEFT JOIN cache__quantity_unit_conversions_resolved quc_consume
//   ON p.id = quc_consume.product_id
//   AND p.qu_id_consume = quc_consume.from_qu_id
//   AND p.qu_id_stock = quc_consume.to_qu_id
// LEFT JOIN cache__quantity_unit_conversions_resolved quc_price
//   ON p.id = quc_price.product_id
//   AND p.qu_id_price = quc_price.from_qu_id
//   AND p.qu_id_stock = quc_price.to_qu_id
// LEFT JOIN product_barcodes_comma_separated bc
//   ON p.id = bc.product_id

type Row = ViewRow<"products_view">;

/** Port of the view `products_view` (products with sub-product flag, unit factors and barcodes). */
export const products_view: ReadModel<Row> = {
  name: "products_view",
  columns: VIEW_SCHEMA.products_view.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeProductsView(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("products_view", rows as Row[], options);
  },
};
