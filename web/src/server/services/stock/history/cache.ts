// Owner WP: P2-06
import "server-only";

import type { Repository } from "@/server/contracts";
import { transactionLocal } from "@/server/db/transaction";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { StockData } from "@/server/services/stock/queries";
import { col, groupKey, type Raw } from "@/server/services/stock/queries/sql";

import {
  type HistoryScope,
  productHistoryScope,
  productsAveragePriceRaw,
  productsLastPurchasedRaw,
} from "./views";

/**
 * The `stock_log` rows the cache hooks have read in the running transaction attempt (FIX-003).
 * A booking fires the hooks several times for one product (stock_log insert, compaction updates);
 * each refresh used to re-read all of the product's `stock_log` rows twice. Now the first refresh
 * of a product loads them, and every later `stock_log` write of the transaction is applied to
 * this copy by the hooks themselves ({@link trackStockLogWrite}), so it stays equal to the table.
 *
 * Invariants: `products` holds every product whose rows are all in `rows`, `stockIds` every
 * `stock_id` whose rows are all in `rows`. Both stay true because every `stock_log` write fires
 * `stock_log_INS` / `stock_log_UPD` / `stock_log_DEL`, which report the new row (or the deleted
 * one) here. The copy lives only as long as the transaction attempt (`transactionLocal`).
 */
interface LoadedStockLog {
  readonly rows: Map<string, Raw>;
  readonly products: Set<string>;
  readonly stockIds: Set<string>;
}

const LOADED = Symbol("stock-history.loaded-stock-log");

const key = (value: StoredValue): string => groupKey([value]);

function loadedStockLog(): LoadedStockLog | undefined {
  return transactionLocal(LOADED, () => ({
    rows: new Map<string, Raw>(),
    products: new Set<string>(),
    stockIds: new Set<string>(),
  }));
}

/**
 * Applies a `stock_log` write to the rows loaded in this transaction: `NEW` after an insert or
 * update, `OLD` of a deleted row (`deleted`). Called by the `stock_log` AFTER hooks before they
 * refresh the caches. Outside a transaction it does nothing.
 */
export function trackStockLogWrite(row: object, deleted = false): void {
  const loaded = loadedStockLog();
  if (!loaded) return;
  const raw = row as Raw;
  const id = key(col(raw, "id"));
  if (deleted) loaded.rows.delete(id);
  else loaded.rows.set(id, raw);
}

/**
 * One product's rows plus all rows sharing their `stock_id`s (what {@link productHistoryScope}
 * reads), served from the rows loaded in this transaction and completed with at most two reads.
 */
async function trackedProductScope(
  repository: Repository,
  productId: StoredValue,
  loaded: LoadedStockLog,
): Promise<HistoryScope> {
  const add = (rows: readonly Raw[]) => {
    for (const r of rows) loaded.rows.set(key(col(r, "id")), r);
  };
  const productKey = key(productId);
  if (!loaded.products.has(productKey)) {
    add(
      (await repository.find("stock_log", { product_id: productId } as never)) as unknown as Raw[],
    );
    loaded.products.add(productKey);
  }
  const own = [...loaded.rows.values()].filter((r) => key(col(r, "product_id")) === productKey);
  const stockIds = new Map<string, StoredValue>();
  for (const r of own) {
    const s = col(r, "stock_id");
    if (s !== null) stockIds.set(key(s), s);
  }
  const missing = [...stockIds].filter(([k]) => !loaded.stockIds.has(k)).map(([, s]) => s);
  if (missing.length > 0) {
    add(
      (await repository.find("stock_log", {
        stock_id: { $in: missing },
      } as never)) as unknown as Raw[],
    );
    for (const s of missing) loaded.stockIds.add(key(s));
  }
  const rows = [...loaded.rows.values()].filter(
    (r) => key(col(r, "product_id")) === productKey || stockIds.has(key(col(r, "stock_id"))),
  );
  return { data: new StockData(repository), stockLog: rows.sort(byIdAsc) };
}

const byIdAsc = (a: Raw, b: Raw): number => compareStored(col(a, "id"), col(b, "id"));

/**
 * The cache refresh of the legacy triggers `stock_log_INS` / `stock_log_UPD`: `INSERT OR REPLACE`
 * the product's rows of `products_average_price` and `products_last_purchased` into
 * `cache__products_average_price` and `cache__products_last_purchased`. When the view has no row
 * for the product (e.g. every purchase undone), the old cache row stays, as in SQLite.
 *
 * Every call still writes (the cache rows get a new id on each REPLACE, like legacy); inside a
 * transaction the product's `stock_log` rows are read once (FIX-003, see {@link LoadedStockLog}).
 */
export async function refreshProductHistoryCaches(
  repository: Repository,
  productId: StoredValue,
): Promise<void> {
  const loaded = productId === null ? undefined : loadedStockLog();
  const scope = loaded
    ? await trackedProductScope(repository, productId, loaded)
    : await productHistoryScope(repository, productId);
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
