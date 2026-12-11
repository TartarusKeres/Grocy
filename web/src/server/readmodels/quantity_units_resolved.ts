// Owner WP: P2-03
// Legacy view `quantity_units_resolved` (final definition in migrations/0126.sql).
// Stub created by P1-02: Not implemented (WP P2-03)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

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

export const quantity_units_resolved: ReadModel<ViewRow<"quantity_units_resolved">> = stubReadModel(
  "quantity_units_resolved",
  "P2-03",
);
