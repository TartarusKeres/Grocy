// Owner WP: P2-04
// Legacy view `product_barcodes_comma_separated` (final definition in migrations/0123.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";

import { computeBarcodesCommaSeparated } from "@/server/services/products";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW product_barcodes_comma_separated
// AS
// SELECT
//   pb.id, -- Dummy, LessQL needs an id column
//   pb.product_id,
//   GROUP_CONCAT(pb.barcode) AS barcodes
// FROM product_barcodes pb
// JOIN products p
//   ON pb.product_id = p.id
// WHERE p.active = 1
// GROUP BY pb.product_id

type Row = ViewRow<"product_barcodes_comma_separated">;

/** Port of the view `product_barcodes_comma_separated` (one row per active product with barcodes). */
export const product_barcodes_comma_separated: ReadModel<Row> = {
  name: "product_barcodes_comma_separated",
  columns: VIEW_SCHEMA.product_barcodes_comma_separated.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeBarcodesCommaSeparated(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("product_barcodes_comma_separated", rows as Row[], options);
  },
};
