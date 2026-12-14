// Owner WP: P2-06
// Legacy trigger `stock_log_DEL` on `stock_log`: AFTER DELETE, fire order 1 (final definition in migrations/0226.sql).
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { trackStockLogWrite } from "@/server/services/stock/history";

// Legacy SQL (migration-plan/reference/legacy-schema.sql):
//
// CREATE TRIGGER stock_log_DEL AFTER DELETE ON stock_log
// BEGIN
//   -- Update products_average_price cache
//   DELETE FROM cache__products_average_price
//   WHERE product_id = OLD.id;
//
//   -- Update products_last_purchased cache
//   DELETE FROM cache__products_last_purchased
//   WHERE product_id = OLD.id;
// END

export const stock_log_DEL: TriggerHook<"stock_log", "DELETE"> = {
  name: "stock_log_DEL",
  table: "stock_log",
  timing: "AFTER",
  event: "DELETE",
  async run(ctx, _NEW, OLD) {
    trackStockLogWrite(OLD, true);
    // Legacy compares product_id with OLD.id (the stock_log row id), not OLD.product_id: kept.
    const filter = { product_id: OLD.id } as never;
    await ctx.repository.delete("cache__products_average_price", filter);
    await ctx.repository.delete("cache__products_last_purchased", filter);
  },
};
