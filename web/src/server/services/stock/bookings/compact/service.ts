// Owner WP: P2-07
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { computeStockSplits } from "@/server/services/stock/queries";

import { phpFloat } from "../common";

const ids = (group: unknown): string[] =>
  group === null || group === undefined ? [] : String(group).split(",");

/**
 * Port of StockService::CompactStockEntries: merges stock entries that differ only in `stock_id`
 * (the `stock_splits` view) into the entry with the highest id, keeping the smallest stock_id and
 * moving the `stock_log` rows to it. `productId` null (or 0, PHP `== null`) compacts all products.
 * Every write goes through the repository, so the stock and stock_log hooks fire like the legacy
 * UPDATE/DELETE statements.
 */
export async function compactStockEntries(
  ctx: RequestContext,
  productId: number | null = null,
): Promise<void> {
  await withTransaction(async () => {
    const repository = createRepository(ctx);
    let splits = await computeStockSplits(createRepository(ctx, { raw: true }));
    if (productId) splits = splits.filter((s) => Number(s.product_id) === productId);

    for (const split of splits) {
      const keepStockId = String(split.stock_id_to_keep);
      for (const stockId of ids(split.stock_id_group)) {
        if (stockId === keepStockId) continue;
        await repository.update("stock", { stock_id: stockId }, { stock_id: keepStockId });
        await repository.update("stock_log", { stock_id: stockId }, { stock_id: keepStockId });
      }
      const keepId = String(split.id_to_keep);
      const total = phpFloat(Number(split.total_amount));
      for (const id of ids(split.id_group)) {
        if (id !== keepId) await repository.delete("stock", { id: Number(id) });
        else await repository.update("stock", { id: Number(id) }, { amount: total });
      }
    }
  });
}
