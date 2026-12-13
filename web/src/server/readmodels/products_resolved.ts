// Owner WP: P2-04
// Legacy view `products_resolved` (final definition in migrations/0106.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";

import { computeProductsResolved } from "@/server/services/products";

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

type Row = ViewRow<"products_resolved">;

/** Port of the view `products_resolved` (active products → their parent, or themselves). */
export const products_resolved: ReadModel<Row> = {
  name: "products_resolved",
  columns: VIEW_SCHEMA.products_resolved.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeProductsResolved(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>("products_resolved", rows as Row[], options);
  },
};
