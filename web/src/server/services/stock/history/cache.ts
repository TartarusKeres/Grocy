// Owner WP: P2-06
import "server-only";

import type { Repository } from "@/server/contracts";
import { sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { productHistoryScope, productsAveragePriceRaw, productsLastPurchasedRaw } from "./views";

/**
 * The cache refresh of the legacy triggers `stock_log_INS` / `stock_log_UPD`: `INSERT OR REPLACE`
 * the product's rows of `products_average_price` and `products_last_purchased` into
 * `cache__products_average_price` and `cache__products_last_purchased`. When the view has no row
 * for the product (e.g. every purchase undone), the old cache row stays, as in SQLite.
 *
 * Every call still writes (the cache rows get a new id on each REPLACE, like legacy); inside a
 * transaction the product's `stock_log` rows are read once (FIX-003, {@link productHistoryScope}).
 */
export async function refreshProductHistoryCaches(
  repository: Repository,
  productId: StoredValue,
): Promise<void> {
  const scope = await productHistoryScope(repository, productId);
  const own = (rows: Record<string, StoredValue>[]) =>
    rows.filter((r) => sqlEquals(r.product_id ?? null, productId));
  for (const row of own(productsAveragePriceRaw(scope))) {
    await repository.insertOrReplace("cache__products_average_price", {
      product_id: row.product_id,
      price: row.price,
    } as never);
  }
  for (const row of own(productsLastPurchasedRaw(scope))) {
    await repository.insertOrReplace("cache__products_last_purchased", {
      product_id: row.product_id,
      amount: row.amount,
      best_before_date: row.best_before_date,
      purchased_date: row.purchased_date,
      price: row.price,
      location_id: row.location_id,
      shopping_location_id: row.shopping_location_id,
    } as never);
  }
}
