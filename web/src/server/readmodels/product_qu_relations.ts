// Owner WP: P2-03
// Legacy view `product_qu_relations` (final definition in migrations/0126.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import {
  computeProductQuRelations,
  emptyToNull,
  loadResolveInput,
} from "@/server/services/quantity-units";

import { applyReadModelOptions } from "../auth/permission-views";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW product_qu_relations
// AS
// -- This view builds which product is related to which QU, direct or indirect, based on QU conversions
//
// -- The products stock QU
// SELECT
//   -1 AS id, -- Dummy, LessQL needs an id column
//   p.id AS product_id,
//   p.qu_id_stock AS qu_id
// FROM products p
//
// UNION
//
// -- The products purchase QU
// SELECT
//   -1 AS id, -- Dummy, LessQL needs an id column
//   p.id AS product_id,
//   p.qu_id_purchase AS qu_id
// FROM products p
//
// UNION
//
// -- All (direct) product conversions (product overrides)
// SELECT
//   -1 AS id, -- Dummy, LessQL needs an id column
//   quc.product_id,
//   quc.to_qu_id AS qu_id
// FROM quantity_unit_conversions quc
// WHERE quc.product_id IS NOT NULL
//
// UNION
//
// -- All (indirect) default QU conversions
// SELECT
//   -1 AS id, -- Dummy, LessQL needs an id column
//   p.id AS product_id,
//   qur2.qu_id
// from products p
// JOIN quantity_unit_conversions quc
//   ON (p.qu_id_stock = quc.from_qu_id OR p.qu_id_purchase = quc.from_qu_id)
//   AND p.id = quc.product_id
// JOIN quantity_units_resolved qur1
//   ON quc.to_qu_id = qur1.qu_id
// JOIN quantity_units_resolved qur2
//   ON qur1.related_qu_id = qur2.qu_id

type Row = ViewRow<"product_qu_relations">;

/** Port of the view `product_qu_relations` (computed in TypeScript, `UNION` order). */
export const product_qu_relations: ReadModel<Row> = {
  name: "product_qu_relations",
  columns: VIEW_SCHEMA.product_qu_relations.map((c) => c.name),
  async query(ctx, options) {
    const input = await loadResolveInput(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "product_qu_relations",
      computeProductQuRelations(input).map((r) => ({
        id: r.id,
        product_id: emptyToNull(r.product_id),
        qu_id: emptyToNull(r.qu_id),
      })) as Row[],
      options,
    );
  },
};
