// Owner WP: P2-04
// Legacy view `products_resolved` (final definition in migrations/0106.sql).
// Stub created by P1-02: Not implemented (WP P2-04)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW products_resolved
// AS
// SELECT
//     CASE
//         WHEN p.parent_product_id IS NULL THEN
//             p.id
//         ELSE
//             p.parent_product_id
//     END AS parent_product_id,
//     p.id as sub_product_id
// FROM products p
// WHERE p.active = 1

export const products_resolved: ReadModel<ViewRow<"products_resolved">> = stubReadModel(
  "products_resolved",
  "P2-04",
);
