// Owner WP: P2-04
// Legacy view `product_barcodes_comma_separated` (final definition in migrations/0123.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const product_barcodes_comma_separated: ReadModel<
  ViewRow<"product_barcodes_comma_separated">
> = stubReadModel("product_barcodes_comma_separated", "P2-04");
