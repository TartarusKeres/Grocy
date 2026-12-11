// Owner WP: P2-09
// Legacy view `uihelper_shopping_list` (final definition in migrations/0251.sql); exposed via /api/objects.
// Stub created by P1-02: Not implemented (WP P2-09)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW uihelper_shopping_list
// AS
// SELECT
//   sl.*,
//   p.name AS product_name,
//   plp.price * IFNULL(quc.factor, 1.0) AS last_price_unit,
//   plp.price * sl.amount AS last_price_total,
//   plp.price AS price,
//   st.name AS default_shopping_location_name,
//   qu.name AS qu_name,
//   qu.name_plural AS qu_name_plural,
//   pg.id AS product_group_id,
//   pg.name AS product_group_name,
//   pbcs.barcodes AS product_barcodes
// FROM shopping_list sl
// LEFT JOIN products p
//   ON sl.product_id = p.id
// LEFT JOIN cache__products_last_purchased plp
//   ON sl.product_id = plp.product_id
// LEFT JOIN shopping_locations st
//   ON p.shopping_location_id = st.id
// LEFT JOIN quantity_units qu
//   ON sl.qu_id = qu.id
// LEFT JOIN product_groups pg
//   ON p.product_group_id = pg.id
// LEFT JOIN cache__quantity_unit_conversions_resolved quc
//   ON p.id = quc.product_id
//   AND p.qu_id_stock = quc.to_qu_id
//   AND sl.qu_id = quc.from_qu_id
// LEFT JOIN product_barcodes_comma_separated pbcs
//   ON sl.product_id = pbcs.product_id

export const uihelper_shopping_list: ReadModel<ViewRow<"uihelper_shopping_list">> = stubReadModel(
  "uihelper_shopping_list",
  "P2-09",
);
