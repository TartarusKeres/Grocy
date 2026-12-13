// Owner WP: P2-03
// Legacy view `quantity_units_resolved` (final definition in migrations/0126.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import {
  computeQuantityUnitsResolved,
  emptyToNull,
  loadResolveInput,
} from "@/server/services/quantity-units";

import { applyReadModelOptions } from "../auth/permission-views";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW quantity_units_resolved
// AS
// -- This view builds the relationship between QUs based on their (default) conversions
//
// SELECT
//   -1 AS id, -- Dummy, LessQL needs an id column
//   qu.id AS qu_id,
//   quc.to_qu_id AS related_qu_id,
//   quc.factor
// FROM quantity_units qu
// JOIN quantity_unit_conversions quc
//   ON qu.id = quc.from_qu_id
//   AND quc.product_id IS NULL

type Row = ViewRow<"quantity_units_resolved">;

/** Port of the view `quantity_units_resolved` (computed in TypeScript). */
export const quantity_units_resolved: ReadModel<Row> = {
  name: "quantity_units_resolved",
  columns: VIEW_SCHEMA.quantity_units_resolved.map((c) => c.name),
  async query(ctx, options) {
    const input = await loadResolveInput(createRepository(ctx, { raw: true }));
    return applyReadModelOptions<Row>(
      "quantity_units_resolved",
      computeQuantityUnitsResolved(input).map((r) => ({
        id: r.id,
        qu_id: r.qu_id,
        related_qu_id: emptyToNull(r.related_qu_id),
        factor: emptyToNull(r.factor),
      })) as Row[],
      options,
    );
  },
};
