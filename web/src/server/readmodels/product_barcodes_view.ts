// Owner WP: P2-04
// Legacy view `product_barcodes_view` (final definition in migrations/0238.sql); exposed via /api/objects.
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";

import { computeProductBarcodesView } from "@/server/services/products";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW product_barcodes_view
// AS
// SELECT
//   pb.id,
//   pb.product_id,
//   pb.barcode,
//   pb.qu_id,
//   pb.amount,
//   pb.shopping_location_id,
//   pb.last_price,
//   pb.note
// FROM product_barcodes pb
//
// UNION ALL
//
// -- Product Grocycodes
// SELECT
//   p.id,
//   p.id AS product_id,
//   'grcy:p:' || CAST(p.id AS TEXT) AS barcode,
//   p.qu_id_stock AS qu_id,
//   NULL AS amount,
//   NULL AS shopping_location_id,
//   NULL AS last_price,
//   NULL AS note
// FROM products p

type Row = ViewRow<"product_barcodes_view">;

/** Port of the view `product_barcodes_view` (barcodes, then one Grocycode per product). */
export const product_barcodes_view: ReadModel<Row> = {
  name: "product_barcodes_view",
  columns: VIEW_SCHEMA.product_barcodes_view.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeProductBarcodesView(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("product_barcodes_view", rows as Row[], options);
  },
};
