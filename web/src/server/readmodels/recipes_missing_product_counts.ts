// Owner WP: P2-10
// Legacy view `recipes_missing_product_counts` (final definition in migrations/0158.sql).
// Stub created by P1-02: Not implemented (WP P2-10)
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE VIEW recipes_missing_product_counts
// AS
// SELECT
//   recipe_id,
//   COUNT(*) AS missing_products_count
// FROM recipes_pos_resolved
// WHERE need_fulfilled = 0
// GROUP BY recipe_id

export const recipes_missing_product_counts: ReadModel<ViewRow<"recipes_missing_product_counts">> =
  stubReadModel("recipes_missing_product_counts", "P2-10");
