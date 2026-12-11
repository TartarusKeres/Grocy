// Owner WP: P2-06
// Legacy view `products_current_price` (final definition in migrations/0226.sql).
// Stub created by P1-02: Not implemented (WP P2-06)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW products_current_price
// AS
//
// /*
//   Current price per product,
//   based on the stock entry to use next,
//   or on the last price if the product is currently not in stock
// */
//
// SELECT
//   -1 AS id, -- Dummy,
//   p.id AS product_id,
//   IFNULL(snu.price, plp.price) AS price
// FROM products p
// LEFT JOIN (
//   SELECT
//     product_id,
//     MAX(priority),
//     price -- Bare column, ref https://www.sqlite.org/lang_select.html#bare_columns_in_an_aggregate_query
//   FROM stock_next_use
//   GROUP BY product_id
//   ORDER BY priority DESC, open DESC, best_before_date ASC, purchased_date ASC
//   ) snu
//   ON p.id = snu.product_id
// LEFT JOIN cache__products_last_purchased plp
//   ON p.id = plp.product_id

export const products_current_price: ReadModel<ViewRow<"products_current_price">> = stubReadModel(
  "products_current_price",
  "P2-06",
);
