// Owner WP: P2-06
import "server-only";

import type { Repository } from "@/server/contracts";
import { getUserDisplayName } from "@/server/auth/users";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { transactionLocal } from "@/server/db/transaction";
import { StockData, stockNextUseRaw } from "@/server/services/stock/queries";
import {
  col,
  groupKey,
  gtZero,
  ifNull,
  is,
  julianDay,
  max,
  min,
  mul,
  num,
  out,
  sum,
  type Raw,
} from "@/server/services/stock/queries/sql";

/**
 * The stock history views (prices, last purchase, shelf life, journals) computed in TypeScript
 * from raw stored values with SQLite semantics (`''` is not NULL). Every `*Raw` function returns
 * stored values (for the cache hooks); the `compute*` functions return output rows
 * (data-model.md: `''` → `null`, legacy column order).
 *
 * The `stock_log`-based views take a {@link HistoryScope}: either the whole table or, for the
 * cache hooks, one product's rows plus every row sharing one of their `stock_id`s (enough to
 * evaluate `stock_edited_entries` for that product's entries).
 */

type Row = Record<string, StoredValue>;

/** The `stock_log` rows a computation sees, and the other tables (lazily loaded). */
export interface HistoryScope {
  readonly data: StockData;
  readonly stockLog: readonly Raw[];
}

function data(source: Repository | StockData): StockData {
  return source instanceof StockData ? source : new StockData(source);
}

const byIdAsc = (a: Raw, b: Raw) => compareStored(col(a, "id"), col(b, "id"));

/** The whole `stock_log` table. */
export async function historyScope(source: Repository | StockData): Promise<HistoryScope> {
  const d = data(source);
  return { data: d, stockLog: [...(await d.table("stock_log"))].sort(byIdAsc) };
}

/**
 * The `stock_log` rows {@link productHistoryScope} has read in the running transaction attempt
 * (FIX-003): the cache hooks and the product details of a booking share them.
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

/** {@link productHistoryScope} from the rows loaded in this transaction, plus at most two reads. */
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

/**
 * One product's `stock_log` rows plus all rows sharing their `stock_id`s (cache hooks, product
 * details). Inside a transaction they are read once per product ({@link LoadedStockLog}).
 */
export async function productHistoryScope(
  repository: Repository,
  productId: StoredValue,
): Promise<HistoryScope> {
  const d = new StockData(repository);
  if (productId === null) return { data: d, stockLog: [] };
  const loaded = loadedStockLog();
  if (loaded) return trackedProductScope(repository, productId, loaded);
  const own = (await repository.find("stock_log", {
    product_id: productId,
  } as never)) as unknown as Raw[];
  const stockIds = [...new Set(own.map((r) => col(r, "stock_id")).filter((s) => s !== null))];
  const shared =
    stockIds.length === 0
      ? []
      : ((await repository.find("stock_log", {
          stock_id: { $in: stockIds },
        } as never)) as unknown as Raw[]);
  const rows = new Map<string, Raw>();
  for (const r of [...own, ...shared]) rows.set(groupKey([col(r, "id")]), r);
  return { data: d, stockLog: [...rows.values()].sort(byIdAsc) };
}

/** Rows indexed by id (SQL identity: `5` and `'5'` differ). */
function byId(rows: readonly Raw[]): (id: StoredValue) => Raw | undefined {
  const map = new Map<string, Raw>();
  for (const r of rows) {
    const id = col(r, "id");
    if (id !== null) map.set(groupKey([id]), r);
  }
  return (id) => (id === null ? undefined : map.get(groupKey([id])));
}

/** Rows grouped by one column (NULL keys dropped: they never match a join). */
function groupBy(rows: readonly Raw[], column: string): (key: StoredValue) => Raw[] {
  const map = new Map<string, Raw[]>();
  for (const r of rows) {
    const key = col(r, column);
    if (key === null) continue;
    const k = groupKey([key]);
    let list = map.get(k);
    if (!list) map.set(k, (list = []));
    list.push(r);
  }
  return (key) => (key === null ? [] : (map.get(groupKey([key])) ?? []));
}

function output(rows: readonly Row[]): Row[] {
  return rows.map((r) => {
    const o: Row = {};
    for (const [k, v] of Object.entries(r)) o[k] = out(v);
    return o;
  });
}

// --- typed arithmetic (SQLite INTEGER vs REAL) ---------------------------------------------------

/**
 * A number with its SQLite storage class. Columns with NUMERIC affinity (`DECIMAL(15, 2)`) store
 * integral values as INTEGER, so a stored integral number is an INTEGER; INTEGER arithmetic stays
 * INTEGER and `INTEGER / INTEGER` truncates (legacy `products_average_price` relies on it).
 */
interface Typed {
  readonly value: number;
  readonly int: boolean;
}

function typed(value: StoredValue): Typed | null {
  const n = num(value);
  if (n === null) return null;
  return {
    value: n,
    int: typeof value === "number" ? Number.isInteger(value) : Number.isInteger(n),
  };
}

function tMul(a: Typed | null, b: Typed | null): Typed | null {
  return a === null || b === null ? null : { value: a.value * b.value, int: a.int && b.int };
}

function tSub(a: Typed | null, b: Typed | null): Typed | null {
  return a === null || b === null ? null : { value: a.value - b.value, int: a.int && b.int };
}

/** SQL `SUM()`: INTEGER while every input is INTEGER, NULL when no value. */
function tSum(values: readonly (Typed | null)[]): Typed | null {
  let total: Typed | null = null;
  for (const v of values) {
    if (v === null) continue;
    total = total === null ? v : { value: total.value + v.value, int: total.int && v.int };
  }
  return total;
}

/** SQL `a / b`: NULL for division by zero, truncating INTEGER division. */
function tDiv(a: Typed | null, b: Typed | null): Typed | null {
  if (a === null || b === null || b.value === 0) return null;
  if (a.int && b.int) return { value: Math.trunc(a.value / b.value), int: true };
  return { value: a.value / b.value, int: false };
}

const tValue = (t: Typed | null): StoredValue => (t === null ? null : t.value);

/** SQL `x < 0` (NULL false, text is greater than any number). */
function ltZero(value: StoredValue): boolean {
  return typeof value === "number" && value < 0;
}

// --- stock_edited_entries --------------------------------------------------------------------------

const ORIGIN_TYPES = ["purchase", "inventory-correction", "self-production"];
const isOrigin = (r: Raw) => ORIGIN_TYPES.some((t) => sqlEquals(col(r, "transaction_type"), t));
const isType = (r: Raw, type: string) => sqlEquals(col(r, "transaction_type"), type);

interface EditedEntry {
  stock_id: StoredValue;
  stock_log_id_of_newest_edited_entry: StoredValue;
  edited_origin_amount: Typed | null;
}

/** `stock_edited_entries` (one row per edited origin `stock_id`). */
function editedEntries(scope: HistoryScope): EditedEntry[] {
  const log = scope.stockLog;
  const byStockId = groupBy(log, "stock_id");
  const logById = byId(log);
  const result = new Map<string, EditedEntry>();
  for (const add of log) {
    if (!isOrigin(add) || !gtZero(col(add, "amount"))) continue;
    const stockId = col(add, "stock_id");
    const key = groupKey([stockId]);
    if (result.has(key)) continue;
    const newest = max(
      byStockId(stockId)
        .filter((e) => isType(e, "stock-edit-new"))
        .map((e) => col(e, "id")),
    );
    if (newest === null) continue; // JOIN without a match
    const newestRow = logById(newest);
    if (!newestRow) continue;
    const consumed = tSum(
      byStockId(stockId)
        .filter(
          (c) =>
            (isType(c, "consume") || isType(c, "inventory-correction")) &&
            compareStored(col(c, "id"), newest) < 0 &&
            col(c, "id") !== null &&
            ltZero(col(c, "amount")) &&
            is(col(c, "undone"), 0),
        )
        .map((c) => typed(col(c, "amount"))),
    );
    result.set(key, {
      stock_id: stockId,
      stock_log_id_of_newest_edited_entry: newest,
      edited_origin_amount: tSub(
        typed(col(newestRow, "amount")),
        consumed ?? { value: 0, int: true },
      ),
    });
  }
  return [...result.values()];
}

/** The view `stock_edited_entries`. */
export async function computeStockEditedEntries(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  return output(
    editedEntries(scope).map((e) => ({
      stock_id: e.stock_id,
      stock_log_id_of_newest_edited_entry: e.stock_log_id_of_newest_edited_entry,
      edited_origin_amount: tValue(e.edited_origin_amount),
    })),
  );
}

// --- products_price_history / products_average_price -----------------------------------------------

interface Edits {
  entries: EditedEntry[];
  byStockId: (stockId: StoredValue) => EditedEntry | undefined;
  /** `stock_id IN (SELECT stock_id FROM stock_edited_entries)` */
  edited: (stockId: StoredValue) => boolean;
  /** `id IN (SELECT stock_log_id_of_newest_edited_entry FROM stock_edited_entries)` */
  newest: (id: StoredValue) => boolean;
}

function edits(scope: HistoryScope): Edits {
  const entries = editedEntries(scope);
  const stockIds = new Map(entries.map((e) => [groupKey([e.stock_id]), e]));
  const newestIds = new Set(entries.map((e) => groupKey([e.stock_log_id_of_newest_edited_entry])));
  return {
    entries,
    byStockId: (s) => (s === null ? undefined : stockIds.get(groupKey([s]))),
    edited: (s) => s !== null && stockIds.has(groupKey([s])),
    newest: (id) => id !== null && newestIds.has(groupKey([id])),
  };
}

/** One priced origin entry (the inner `sl` of the price views), with its effective amount. */
interface Priced {
  row: Raw;
  amount: Typed | null;
}

/** The filtered `sl` rows shared by `products_price_history` and `products_average_price`. */
function pricedEntries(scope: HistoryScope, e: Edits = edits(scope)): Priced[] {
  const result: Priced[] = [];
  for (const sl of scope.stockLog) {
    const editedOrigin = isType(sl, "stock-edit-new")
      ? (e.byStockId(col(sl, "stock_id"))?.edited_origin_amount ?? null)
      : null;
    if (!is(col(sl, "undone"), 0)) continue;
    const unedited = isOrigin(sl) && !e.edited(col(sl, "stock_id"));
    const newestEdit = isType(sl, "stock-edit-new") && e.newest(col(sl, "id"));
    if (!unedited && !newestEdit) continue;
    if (!gtZero(ifNull(col(sl, "price"), 0))) continue;
    if (!gtZero(ifNull(col(sl, "amount"), 0))) continue;
    result.push({ row: sl, amount: editedOrigin ?? typed(col(sl, "amount")) });
  }
  return result;
}

export const PRICE_HISTORY_COLUMNS = [
  "id",
  "product_id",
  "price",
  "amount",
  "purchased_date",
  "shopping_location_id",
  "transaction_type",
] as const;

/** `products_price_history`, stored values, in `stock_log` id order. */
export function productsPriceHistoryRaw(scope: HistoryScope, e?: Edits): Row[] {
  return pricedEntries(scope, e).map(({ row, amount }) => ({
    id: col(row, "product_id"),
    product_id: col(row, "product_id"),
    price: col(row, "price"),
    amount: tValue(amount),
    purchased_date: col(row, "purchased_date"),
    shopping_location_id: col(row, "shopping_location_id"),
    transaction_type: col(row, "transaction_type"),
  }));
}

/** The view `products_price_history`. */
export async function computeProductsPriceHistory(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  return output(productsPriceHistoryRaw(scope));
}

/** `products_average_price`, stored values. */
export function productsAveragePriceRaw(scope: HistoryScope): Row[] {
  const groups = new Map<string, { productId: StoredValue; rows: Priced[] }>();
  for (const p of pricedEntries(scope)) {
    const productId = col(p.row, "product_id");
    const key = groupKey([productId]);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { productId, rows: [] }));
    g.rows.push(p);
  }
  return [...groups.values()].map(({ productId, rows }) => ({
    id: 1,
    product_id: productId,
    price: tValue(
      tDiv(
        tSum(rows.map((r) => tMul(r.amount, typed(col(r.row, "price"))))),
        tSum(rows.map((r) => r.amount)),
      ),
    ),
  }));
}

/** The view `products_average_price`. */
export async function computeProductsAveragePrice(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  return output(productsAveragePriceRaw(scope));
}

// --- products_last_purchased -----------------------------------------------------------------------

/** The scan order of `stock_log` through index `ix_stock_log_performance2` (ties of ORDER BY). */
const PERFORMANCE2 = [
  "product_id",
  "best_before_date",
  "purchased_date",
  "transaction_type",
  "stock_id",
  "undone",
  "id",
];
function performance2Order(a: Raw, b: Raw): number {
  for (const c of PERFORMANCE2) {
    const r = compareStored(col(a, c), col(b, c));
    if (r !== 0) return r;
  }
  return 0;
}

/** `products_last_purchased`, stored values. */
export function productsLastPurchasedRaw(scope: HistoryScope): Row[] {
  const e = edits(scope);
  // sl1/sl2 filter: unedited origin entries, or the newest edit of an edited entry.
  const candidates = scope.stockLog.filter(
    (sl) =>
      is(col(sl, "undone"), 0) &&
      ((isOrigin(sl) && !e.edited(col(sl, "stock_id"))) ||
        (isType(sl, "stock-edit-new") && e.edited(col(sl, "stock_id")) && e.newest(col(sl, "id")))),
  );
  const byProduct = new Map<string, { productId: StoredValue; rows: Raw[] }>();
  for (const sl of candidates) {
    const productId = col(sl, "product_id");
    const key = groupKey([productId]);
    let g = byProduct.get(key);
    if (!g) byProduct.set(key, (g = { productId, rows: [] }));
    g.rows.push(sl);
  }
  const history = groupBy(
    productsPriceHistoryRaw(scope, e).map((h, i) => ({ ...h, _row: i })),
    "product_id",
  );
  const historyRows = pricedEntries(scope, e).map((p) => p.row);
  const logById = byId(scope.stockLog);

  const rows: Row[] = [];
  for (const { productId, rows: group } of byProduct.values()) {
    if (productId === null) continue;
    const lastDate = max(group.map((sl) => col(sl, "purchased_date")));
    if (lastDate === null) continue;
    const lastId = max(
      group
        .filter((sl) => sqlEquals(col(sl, "purchased_date"), lastDate))
        .map((sl) => col(sl, "id")),
    );
    const sl = logById(lastId);
    if (!sl) continue;
    // Price: newest price history row; ties keep the index scan order.
    const ph = history(productId)
      .map((h) => ({ h, src: historyRows[h._row as number]! }))
      .sort((a, b) => performance2Order(a.src, b.src))
      .sort((a, b) => compareStored(col(b.h, "purchased_date"), col(a.h, "purchased_date")));
    rows.push({
      id: 1,
      product_id: col(sl, "product_id"),
      amount: col(sl, "amount"),
      best_before_date: col(sl, "best_before_date"),
      purchased_date: col(sl, "purchased_date"),
      location_id: col(sl, "location_id"),
      shopping_location_id: col(sl, "shopping_location_id"),
      price: ifNull(ph.length > 0 ? col(ph[0]!.h, "price") : null, 0),
    });
  }
  return rows;
}

/** The view `products_last_purchased`. */
export async function computeProductsLastPurchased(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  return output(productsLastPurchasedRaw(scope));
}

// --- stock_average_product_shelf_life --------------------------------------------------------------

/** `stock_average_product_shelf_life`, stored values. */
export async function stockAverageProductShelfLifeRaw(scope: HistoryScope): Promise<Row[]> {
  const e = edits(scope);
  const x = scope.stockLog.filter(
    (sl) =>
      is(col(sl, "undone"), 0) &&
      ((isOrigin(sl) && !e.edited(col(sl, "stock_id"))) ||
        (isType(sl, "stock-edit-new") && e.edited(col(sl, "stock_id")))),
  );
  const xOf = groupBy(x, "product_id");
  const products = [...(await scope.data.table("products"))].sort(byIdAsc);
  const groups = new Map<string, { id: StoredValue; matches: Raw[] }>();
  for (const p of products) {
    const id = col(p, "id");
    const key = groupKey([id]);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { id, matches: [] }));
    g.matches.push(...xOf(id));
  }
  return [...groups.values()].map(({ id, matches }) => {
    if (matches.length === 0) return { id, average_shelf_life_days: -1 };
    const days = matches
      .map((sl) => {
        const bbd = julianDay(col(sl, "best_before_date"));
        const purchased = julianDay(col(sl, "purchased_date"));
        return bbd === null || purchased === null ? null : bbd - purchased;
      })
      .filter((d): d is number => d !== null);
    return {
      id,
      average_shelf_life_days:
        days.length === 0 ? null : days.reduce((a, b) => a + b, 0) / days.length,
    };
  });
}

/** The view `stock_average_product_shelf_life`. */
export async function computeStockAverageProductShelfLife(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  return output(await stockAverageProductShelfLifeRaw(scope));
}

// --- products_current_price ------------------------------------------------------------------------

/** `products_current_price`, stored values (reads `cache__products_last_purchased`). */
export async function productsCurrentPriceRaw(d: StockData): Promise<Row[]> {
  const products = [...(await d.table("products"))].sort(byIdAsc);
  // The stock entry to use next per product: MAX(priority) = the first in stock_next_use order.
  const nextUse = new Map<string, Row>();
  for (const s of await stockNextUseRaw(d)) {
    const key = groupKey([s.product_id ?? null]);
    if (!nextUse.has(key)) nextUse.set(key, s);
  }
  const lastPurchased = groupBy(await d.table("cache__products_last_purchased"), "product_id");
  const rows: Row[] = [];
  for (const p of products) {
    const id = col(p, "id");
    const snu = id === null ? undefined : nextUse.get(groupKey([id]));
    const plps = lastPurchased(id);
    for (const plp of plps.length === 0 ? [undefined] : plps) {
      rows.push({
        id: -1,
        product_id: id,
        price: ifNull(snu?.price ?? null, col(plp, "price")),
      });
    }
  }
  return rows;
}

/** The view `products_current_price`. */
export async function computeProductsCurrentPrice(source: Repository | StockData): Promise<Row[]> {
  return output(await productsCurrentPriceRaw(data(source)));
}

// --- uihelper_product_details ----------------------------------------------------------------------

const QU_CACHE = "cache__quantity_unit_conversions_resolved";

/** The view `uihelper_product_details`. */
export async function computeUihelperProductDetails(
  source: Repository | StockData,
  options: { productId?: number | null } = {},
): Promise<Row[]> {
  // One product: its stock_log rows (plus rows sharing their stock_ids) are all its columns need
  // (FIX-003); the rows of other products are left out, not computed from a partial scope.
  const productId = options.productId ?? null;
  const scope =
    productId === null
      ? await historyScope(source)
      : await productHistoryScope(
          source instanceof StockData ? source.repository : source,
          productId,
        );
  const d = scope.data;
  const products = [...(await d.table("products"))].sort(byIdAsc);
  const plpOf = groupBy(await d.table("cache__products_last_purchased"), "product_id");
  const papOf = groupBy(await d.table("cache__products_average_price"), "product_id");
  const shelfLife = groupBy(
    (await stockAverageProductShelfLifeRaw(scope)) as unknown as Raw[],
    "id",
  );
  const currentPrice = groupBy(
    (await productsCurrentPriceRaw(d)) as unknown as Raw[],
    "product_id",
  );
  const quCache = await d.table(QU_CACHE);
  const quByProduct = groupBy(quCache, "product_id");
  const stockOf = groupBy(await d.table("stock"), "product_id");
  const consumed = scope.stockLog.filter((sl) => isType(sl, "consume") && is(col(sl, "undone"), 0));
  const consumedOf = groupBy(consumed, "product_id");
  const childOf = groupBy(products, "parent_product_id");

  const leftJoin = <T>(rows: readonly T[]): readonly (T | undefined)[] =>
    rows.length === 0 ? [undefined] : rows;
  const factors = (p: Raw, fromColumn: string): StoredValue[] => {
    const matches = quByProduct(col(p, "id")).filter(
      (c) =>
        sqlEquals(col(p, fromColumn), col(c, "from_qu_id")) &&
        sqlEquals(col(p, "qu_id_stock"), col(c, "to_qu_id")),
    );
    return matches.length === 0 ? [null] : matches.map((c) => col(c, "factor"));
  };
  const asReal = (v: StoredValue): number => num(v) ?? 0;

  const rows: Row[] = [];
  for (const p of products) {
    const id = col(p, "id");
    if (productId !== null && !sqlEquals(id, productId)) continue;
    const used = consumedOf(id);
    const lastUsed = used.length === 0 ? null : max(used.map((sl) => col(sl, "used_date")));
    const stock = stockOf(id);
    const nextDue = stock.length === 0 ? null : min(stock.map((s) => col(s, "best_before_date")));
    const consumeAmount = used.length === 0 ? null : sum(used.map((sl) => col(sl, "amount")));
    const spoiled = used.filter((sl) => is(col(sl, "spoiled"), 1));
    const spoilAmount = spoiled.length === 0 ? null : sum(spoiled.map((sl) => col(sl, "amount")));
    const spoilPercent = mul(spoilAmount, 100.0);
    const spoilRate =
      spoilPercent === null || consumeAmount === null || consumeAmount === 0
        ? 0
        : spoilPercent / consumeAmount;
    const hasChilds = childOf(id).length > 0 ? 1 : 0;
    for (const plp of leftJoin(plpOf(id)))
      for (const pap of leftJoin(papOf(id)))
        for (const sl of leftJoin(shelfLife(id)))
          for (const pcp of leftJoin(currentPrice(id)))
            for (const purchaseFactor of factors(p, "qu_id_purchase"))
              for (const priceFactor of factors(p, "qu_id_price"))
                rows.push({
                  id,
                  last_purchased_date: col(plp, "purchased_date"),
                  last_purchased_price: col(plp, "price"),
                  last_purchased_shopping_location_id: col(plp, "shopping_location_id"),
                  average_price: col(pap, "price"),
                  average_shelf_life_days: col(sl, "average_shelf_life_days"),
                  current_price: col(pcp, "price"),
                  last_used_date: lastUsed,
                  next_due_date: nextDue,
                  spoil_rate: spoilRate,
                  qu_factor_purchase_to_stock: asReal(ifNull(purchaseFactor, 1.0)),
                  qu_factor_price_to_stock: asReal(ifNull(priceFactor, 1.0)),
                  has_childs: hasChilds,
                });
  }
  return output(rows);
}

// --- journals --------------------------------------------------------------------------------------

/** Display names of `users_dto` by user id. */
async function userDisplayNames(
  d: StockData,
): Promise<(id: StoredValue) => StoredValue | undefined> {
  const users = await d.table("users");
  const user = byId(users);
  return (id) => {
    const u = user(id);
    return u
      ? getUserDisplayName(u as unknown as Parameters<typeof getUserDisplayName>[0])
      : undefined;
  };
}

/** The view `uihelper_stock_journal` (in `stock_log` id order). */
export async function computeUihelperStockJournal(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  const d = scope.data;
  const displayName = await userDisplayNames(d);
  const product = byId(await d.table("products"));
  const location = byId(await d.table("locations"));
  const unit = byId(await d.table("quantity_units"));
  const rows: Row[] = [];
  for (const sl of scope.stockLog) {
    const p = product(col(sl, "product_id"));
    if (!p) continue;
    const l = location(col(sl, "location_id"));
    if (!l) continue;
    const qu = unit(col(p, "qu_id_stock"));
    if (!qu) continue;
    rows.push({
      id: col(sl, "id"),
      row_created_timestamp: col(sl, "row_created_timestamp"),
      correlation_id: col(sl, "correlation_id"),
      undone: col(sl, "undone"),
      undone_timestamp: col(sl, "undone_timestamp"),
      transaction_type: col(sl, "transaction_type"),
      spoiled: col(sl, "spoiled"),
      amount: col(sl, "amount"),
      location_id: col(sl, "location_id"),
      location_name: col(l, "name"),
      product_name: col(p, "name"),
      qu_name: col(qu, "name"),
      qu_name_plural: col(qu, "name_plural"),
      user_display_name: displayName(col(sl, "user_id")) ?? null,
      product_id: col(p, "id"),
      note: col(sl, "note"),
      stock_id: col(sl, "stock_id"),
    });
  }
  return output(rows);
}

/** The view `uihelper_stock_journal_summary`. */
export async function computeUihelperStockJournalSummary(
  source: Repository | StockData | HistoryScope,
): Promise<Row[]> {
  const scope = "stockLog" in source ? source : await historyScope(source);
  const d = scope.data;
  const displayName = await userDisplayNames(d);
  const product = byId(await d.table("products"));
  const unit = byId(await d.table("quantity_units"));
  const groups = new Map<string, { row: Row; amounts: StoredValue[] }>();
  for (const sl of scope.stockLog) {
    if (!is(col(sl, "undone"), 0)) continue;
    const name = displayName(col(sl, "user_id"));
    if (name === undefined) continue;
    const p = product(col(sl, "product_id"));
    if (!p) continue;
    const qu = unit(col(p, "qu_id_stock"));
    if (!qu) continue;
    const key = groupKey([col(sl, "user_id"), col(sl, "product_id"), col(sl, "transaction_type")]);
    let g = groups.get(key);
    if (!g) {
      g = {
        row: {
          id: col(sl, "user_id"),
          user_id: col(sl, "user_id"),
          user_display_name: name,
          product_name: col(p, "name"),
          product_id: col(sl, "product_id"),
          transaction_type: col(sl, "transaction_type"),
          qu_name: col(qu, "name"),
          qu_name_plural: col(qu, "name_plural"),
        },
        amounts: [],
      };
      groups.set(key, g);
    }
    g.amounts.push(col(sl, "amount"));
  }
  return output([...groups.values()].map((g) => ({ ...g.row, amount: sum(g.amounts) })));
}
