// Owner WP: P2-10
// Legacy view `recipes_missing_product_counts` (final definition in migrations/0158.sql).
import "server-only";

import { VIEW_SCHEMA, type ReadModel, type ViewRow } from "@/server/contracts";
import { applyReadModelOptions } from "@/server/auth/permission-views";
import { createRepository } from "@/server/db/repository";
import {
  computeRecipesMissingProductCounts,
  volatileStatusInput,
} from "@/server/services/recipes/resolution";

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

type Row = ViewRow<"recipes_missing_product_counts">;

/** Port of the view `recipes_missing_product_counts` (unfulfilled ingredients per recipe). */
export const recipes_missing_product_counts: ReadModel<Row> = {
  name: "recipes_missing_product_counts",
  columns: VIEW_SCHEMA.recipes_missing_product_counts.map((c) => c.name),
  async query(ctx, options) {
    const rows = await computeRecipesMissingProductCounts(
      createRepository(ctx, { raw: true }),
      await volatileStatusInput(ctx),
    );
    return applyReadModelOptions<Row>(
      "recipes_missing_product_counts",
      rows as unknown as Row[],
      options,
    );
  },
};
