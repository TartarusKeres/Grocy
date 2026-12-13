// Owner WP: P2-09
// Test-only helpers for the shopping list route tests (never import from app code).
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

export { apiRequest, read, routeContext } from "@/server/services/users/testing";

/** The items of `listId` (or every item) as `[product_id, amount, qu_id, list, done, note]` tuples. */
export async function items(
  ctx: RequestContext,
  listId?: number,
): Promise<[unknown, unknown, unknown, unknown, unknown, unknown][]> {
  const rows = await createRepository(ctx, { raw: true }).find(
    "shopping_list",
    listId === undefined ? {} : { shopping_list_id: listId },
  );
  return rows.map((r) => [r.product_id, r.amount, r.qu_id, r.shopping_list_id, r.done, r.note]);
}
