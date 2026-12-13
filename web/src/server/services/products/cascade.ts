// Owner WP: P2-04
import "server-only";

import type { Repository } from "@/server/contracts";
import { computeResolvedConversions, sqlEquals } from "@/server/services/quantity-units";

import { stored } from "./sql";

/**
 * `(SELECT factor FROM quantity_unit_conversions_resolved WHERE product_id = :product AND
 * from_qu_id = :from AND to_qu_id = :to LIMIT 1)` on the live view: `undefined` when no row
 * matches, else the first row's factor (which may be NULL).
 */
export async function findResolvedFactor(
  repository: Repository,
  productId: unknown,
  fromQuId: unknown,
  toQuId: unknown,
): Promise<{ readonly factor: number | null } | undefined> {
  const rows = await computeResolvedConversions(repository);
  const row = rows.find(
    (r) =>
      sqlEquals(r.product_id, stored(productId)) &&
      sqlEquals(r.from_qu_id, stored(fromQuId)) &&
      sqlEquals(r.to_qu_id, stored(toQuId)),
  );
  return row ? { factor: row.factor } : undefined;
}
