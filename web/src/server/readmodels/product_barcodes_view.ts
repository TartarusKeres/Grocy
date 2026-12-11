// Owner WP: P2-04
// Legacy view `product_barcodes_view` (final definition in migrations/0238.sql); exposed via /api/objects.
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const product_barcodes_view: ReadModel<ViewRow<"product_barcodes_view">> = stubReadModel(
  "product_barcodes_view",
  "P2-04",
);
