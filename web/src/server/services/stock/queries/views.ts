// Owner WP: P2-05
import "server-only";

import { TABLE_SCHEMA, type Repository, type TableName } from "@/server/contracts";
import { computeBarcodesCommaSeparated } from "@/server/services/products";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";

import {
  castInt,
  col,
  div,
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
  round2,
  startsWithX,
  sum,
  type Raw,
} from "./sql";

/**
 * The current-stock views computed in TypeScript from raw stored values (`createRepository(ctx, {
 * raw: true })` or a hook's `ctx.repository`), with SQLite semantics (`''` is not NULL). Every
 * `compute*` function returns output rows (data-model.md: `''` → `null`, legacy column order);
 * the `*Raw` variants keep stored values for the views built on top of them.
 */

type Row = Record<string, StoredValue>;

/** Lazily loaded tables of one computation (each table read at most once). */
export class StockData {
  private readonly tables = new Map<string, Promise<Raw[]>>();
  private barcodes: Promise<Record<string, unknown>[]> | undefined;

  constructor(readonly repository: Repository) {}

  table(name: TableName): Promise<Raw[]> {
    let rows = this.tables.get(name);
    if (!rows) {
      rows = this.repository.find(name) as Promise<unknown> as Promise<Raw[]>;
      this.tables.set(name, rows);
    }
    return rows;
  }

  barcodesCommaSeparated(): Promise<Record<string, unknown>[]> {
    this.barcodes ??= computeBarcodesCommaSeparated(this.repository);
    return this.barcodes;
  }
}

function data(source: Repository | StockData): StockData {
  return source instanceof StockData ? source : new StockData(source);
}

/** Rows of `products` indexed by id (SQL identity: `5` and `'5'` differ). */
function byId(rows: readonly Raw[]): (id: StoredValue) => Raw | undefined {
  const map = new Map<string, Raw>();
  for (const r of rows) {
    const id = col(r, "id");
    if (id !== null) map.set(groupKey([id]), r);
  }
  return (id) => (id === null ? undefined : map.get(groupKey([id])));
}

// --- products_resolved -----------------------------------------------------------------------------

interface Resolved {
  parent: StoredValue;
  sub: StoredValue;
}

/** `products_resolved`: active products with their parent (or themselves), raw. */
function productsResolved(products: readonly Raw[]): Resolved[] {
  return products
    .filter((p) => is(col(p, "active"), 1))
    .map((p) => {
      const parent = col(p, "parent_product_id");
      return { parent: parent === null ? col(p, "id") : parent, sub: col(p, "id") };
    });
}

// --- stock_current ---------------------------------------------------------------------------------

export const STOCK_CURRENT_COLUMNS = [
  "product_id",
  "amount",
  "amount_aggregated",
  "value",
  "best_before_date",
  "amount_opened",
  "amount_opened_aggregated",
  "is_aggregated_amount",
  "due_type",
] as const;

/** One row of `stock_current`, stored values. */
export type StockCurrentRaw = Record<(typeof STOCK_CURRENT_COLUMNS)[number], StoredValue>;

/** SQL `UNION`: distinct rows (by value), first occurrence kept. */
function union<R extends Row>(rows: readonly R[], columns: readonly string[]): R[] {
  const seen = new Set<string>();
  const result: R[] = [];
  for (const r of rows) {
    const key = groupKey(columns.map((c) => r[c] ?? null));
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(r);
  }
  return result;
}

const CACHE = "cache__quantity_unit_conversions_resolved";

/** `stock_current`, stored values. */
export async function stockCurrentRaw(source: Repository | StockData): Promise<StockCurrentRaw[]> {
  const d = data(source);
  const products = await d.table("products");
  const stock = await d.table("stock");
  const cache = await d.table(CACHE);
  const product = byId(products);
  const resolved = productsResolved(products);

  const stockOf = (productId: StoredValue) =>
    stock.filter((s) => sqlEquals(col(s, "product_id"), productId));
  const sumAmount = (rows: readonly Raw[]) => sum(rows.map((s) => col(s, "amount")));
  const opened = (rows: readonly Raw[]) => rows.filter((s) => is(col(s, "open"), 1));
  const factorOf = (sub: StoredValue, fromQu: StoredValue, toQu: StoredValue): StoredValue[] => {
    const matches = cache.filter(
      (c) =>
        sqlEquals(sub, col(c, "product_id")) &&
        sqlEquals(fromQu, col(c, "from_qu_id")) &&
        sqlEquals(toQu, col(c, "to_qu_id")),
    );
    // LEFT JOIN: no match gives one row with a NULL factor.
    return matches.length === 0 ? [null] : matches.map((c) => col(c, "factor"));
  };

  // Part 1: per parent, sub products rolled up (converted to the parent's stock unit).
  // The legacy plan scans products by parent (index ix_products_performance2), then sub id, then
  // stock: the bare column qucr.factor comes from the group's last row (two MIN/MAX aggregates).
  interface Joined {
    s: Raw;
    pParent: Raw;
    pSub: Raw;
    factor: StoredValue;
  }
  const groups = new Map<string, { parent: StoredValue; rows: Joined[] }>();
  const orderedResolved = [...resolved].sort(
    (a, b) => compareStored(a.parent, b.parent) || compareStored(a.sub, b.sub),
  );
  for (const pr of orderedResolved) {
    const pParent = product(pr.parent);
    const pSub = product(pr.sub);
    if (!pParent || !is(col(pParent, "active"), 1)) continue;
    if (!pSub || !is(col(pSub, "active"), 1)) continue;
    for (const s of stockOf(pr.sub)) {
      for (const factor of factorOf(
        pr.sub,
        col(pSub, "qu_id_stock"),
        col(pParent, "qu_id_stock"),
      )) {
        const key = groupKey([pr.parent]);
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { parent: pr.parent, rows: [] }));
        g.rows.push({ s, pParent, pSub, factor });
      }
    }
  }

  const rows: StockCurrentRaw[] = [];
  for (const { parent, rows: joined } of groups.values()) {
    if (!gtZero(sum(joined.map((j) => col(j.s, "amount"))))) continue;
    const own = stockOf(parent);
    const subs = resolved.filter((r) => sqlEquals(r.parent, parent)).map((r) => r.sub);
    const subOpened = opened(
      stock.filter((s) => subs.some((id) => sqlEquals(col(s, "product_id"), id))),
    );
    const lastFactor = ifNull(joined[joined.length - 1]?.factor ?? null, 1);
    rows.push({
      product_id: parent,
      amount: ifNull(sumAmount(own), 0),
      amount_aggregated: sum(joined.map((j) => mul(col(j.s, "amount"), ifNull(j.factor, 1)))),
      value: ifNull(
        round2(sum(own.map((s) => mul(ifNull(col(s, "price"), 0), col(s, "amount"))))),
        0,
      ),
      best_before_date: min(joined.map((j) => col(j.s, "best_before_date"))),
      amount_opened: ifNull(sumAmount(opened(own)), 0),
      amount_opened_aggregated: mul(ifNull(sumAmount(subOpened), 0), lastFactor),
      is_aggregated_amount: joined.some((j) => col(j.pSub, "parent_product_id") !== null) ? 1 : 0,
      due_type: max(joined.map((j) => col(j.pParent, "due_type"))),
    });
  }

  // Part 2: sub products on their own (no conversion, not aggregated).
  const subGroups = new Map<string, { sub: StoredValue; rows: { s: Raw; pSub: Raw }[] }>();
  for (const pr of resolved) {
    if (pr.parent === null || pr.sub === null || sqlEquals(pr.parent, pr.sub)) continue;
    const pSub = product(pr.sub);
    if (!pSub || !is(col(pSub, "active"), 1)) continue;
    for (const s of stockOf(pr.sub)) {
      const key = groupKey([pr.sub]);
      let g = subGroups.get(key);
      if (!g) subGroups.set(key, (g = { sub: pr.sub, rows: [] }));
      g.rows.push({ s, pSub });
    }
  }
  for (const { sub, rows: joined } of subGroups.values()) {
    const amount = sum(joined.map((j) => col(j.s, "amount")));
    if (!gtZero(amount)) continue;
    const subOpened = ifNull(sumAmount(opened(stockOf(sub))), 0);
    rows.push({
      product_id: sub,
      amount,
      amount_aggregated: amount,
      value: round2(sum(joined.map((j) => mul(ifNull(col(j.s, "price"), 0), col(j.s, "amount"))))),
      best_before_date: min(joined.map((j) => col(j.s, "best_before_date"))),
      amount_opened: subOpened,
      amount_opened_aggregated: subOpened,
      is_aggregated_amount: 0,
      due_type: max(joined.map((j) => col(j.pSub, "due_type"))),
    });
  }

  return union(rows, STOCK_CURRENT_COLUMNS).sort((a, b) =>
    compareStored(a.product_id, b.product_id),
  );
}

function output<R extends Row>(rows: readonly R[]): R[] {
  return rows.map((r) => {
    const o: Row = {};
    for (const [k, v] of Object.entries(r)) o[k] = out(v);
    return o as R;
  });
}

/** The view `stock_current`. */
export async function computeStockCurrent(source: Repository | StockData): Promise<Row[]> {
  return output(await stockCurrentRaw(source));
}

// --- stock_current_locations -----------------------------------------------------------------------

/** The view `stock_current_locations`. */
export async function computeStockCurrentLocations(source: Repository | StockData): Promise<Row[]> {
  const d = data(source);
  const stock = await d.table("stock");
  const location = byId(await d.table("locations"));
  const groups = new Map<string, { s: Raw; l: Raw; amounts: StoredValue[] }>();
  for (const s of stock) {
    const l = location(col(s, "location_id"));
    if (!l) continue;
    const key = groupKey([col(s, "product_id"), col(s, "location_id"), col(l, "name")]);
    const g = groups.get(key);
    if (g) {
      g.amounts.push(col(s, "amount"));
      g.s = s;
      g.l = l;
    } else groups.set(key, { s, l, amounts: [col(s, "amount")] });
  }
  const rows = [...groups.values()].map(({ s, l, amounts }) => ({
    id: 1,
    product_id: col(s, "product_id"),
    amount: sum(amounts),
    location_id: col(s, "location_id"),
    location_name: col(l, "name"),
    location_is_freezer: col(l, "is_freezer"),
  }));
  rows.sort(
    (a, b) =>
      compareStored(a.product_id, b.product_id) ||
      compareStored(a.location_id, b.location_id) ||
      compareStored(a.location_name, b.location_name),
  );
  return output(rows);
}

// --- stock_current_location_content ----------------------------------------------------------------

/** The view `stock_current_location_content`. */
export async function computeStockCurrentLocationContent(
  source: Repository | StockData,
): Promise<Row[]> {
  const d = data(source);
  const stock = await d.table("stock");
  const product = byId(await d.table("products"));
  const groups = new Map<string, { location: StoredValue; productId: StoredValue; rows: Raw[] }>();
  for (const s of stock) {
    const p = product(col(s, "product_id"));
    if (!p || !is(col(p, "active"), 1)) continue;
    const location = ifNull(col(s, "location_id"), col(p, "location_id"));
    const key = groupKey([location, col(s, "product_id")]);
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { location, productId: col(s, "product_id"), rows: [] }));
    g.rows.push(s);
  }
  const rows = [...groups.values()].map(({ location, productId, rows: group }) => {
    const bestBefore = min(group.map((s) => col(s, "best_before_date")));
    // Bare column s.location_id: from the row holding MIN(best_before_date) (the only aggregate).
    const bare =
      group.find((s) => bestBefore !== null && sqlEquals(col(s, "best_before_date"), bestBefore)) ??
      group[group.length - 1];
    const bareLocation = col(bare, "location_id");
    const opened = stock.filter(
      (s) =>
        sqlEquals(col(s, "product_id"), productId) &&
        sqlEquals(col(s, "location_id"), bareLocation) &&
        is(col(s, "open"), 1),
    );
    return {
      location_id: location,
      product_id: productId,
      amount: sum(group.map((s) => col(s, "amount"))),
      value: round2(sum(group.map((s) => mul(ifNull(col(s, "price"), 0), col(s, "amount"))))),
      best_before_date: bestBefore,
      amount_opened: ifNull(sum(opened.map((s) => col(s, "amount"))), 0),
    };
  });
  rows.sort(
    (a, b) =>
      compareStored(a.location_id, b.location_id) || compareStored(a.product_id, b.product_id),
  );
  return output(rows);
}

// --- stock_next_use --------------------------------------------------------------------------------

const STOCK_COLUMNS = TABLE_SCHEMA.stock.map((c) => c.name);

/** `stock_next_use`, stored values (`priority` then `s.*`), in the view's order. */
export async function stockNextUseRaw(source: Repository | StockData): Promise<Row[]> {
  const d = data(source);
  const stock = await d.table("stock");
  const product = byId(await d.table("products"));
  const joined: { s: Raw; atDefault: number }[] = [];
  for (const s of [...stock].sort((a, b) => compareStored(col(a, "id"), col(b, "id")))) {
    const p = product(col(s, "product_id"));
    if (!p) continue;
    const atDefault = sqlEquals(
      ifNull(col(p, "default_consume_location_id"), -1),
      col(s, "location_id"),
    )
      ? 0
      : 1;
    joined.push({ s, atDefault });
  }
  const order = (a: (typeof joined)[number], b: (typeof joined)[number]) =>
    a.atDefault - b.atDefault ||
    compareStored(col(b.s, "open"), col(a.s, "open")) ||
    compareStored(col(a.s, "best_before_date"), col(b.s, "best_before_date")) ||
    compareStored(col(a.s, "purchased_date"), col(b.s, "purchased_date"));
  joined.sort(order);
  const rowNumber = new Map<string, number>();
  return joined.map(({ s }) => {
    const key = groupKey([col(s, "product_id")]);
    const n = (rowNumber.get(key) ?? 0) + 1;
    rowNumber.set(key, n);
    const row: Row = { priority: n * -1 };
    for (const c of STOCK_COLUMNS) row[c] = col(s, c);
    return row;
  });
}

/** The view `stock_next_use`. */
export async function computeStockNextUse(source: Repository | StockData): Promise<Row[]> {
  return output(await stockNextUseRaw(source));
}

// --- stock_splits ----------------------------------------------------------------------------------

/**
 * The view `stock_splits`. The `userfield_values` condition is dropped with userfields
 * (ADR-011): no stock entry has userfield values.
 */
export async function computeStockSplits(source: Repository | StockData): Promise<Row[]> {
  const d = data(source);
  const stock = [...(await d.table("stock"))].sort((a, b) =>
    compareStored(col(a, "id"), col(b, "id")),
  );
  const keyColumns = [
    "product_id",
    "best_before_date",
    "purchased_date",
    "price",
    "open",
    "opened_date",
    "location_id",
    "shopping_location_id",
  ];
  const groups = new Map<string, { key: StoredValue[]; rows: Raw[] }>();
  for (const s of stock) {
    const stockId = col(s, "stock_id");
    if (stockId === null || startsWithX(stockId)) continue;
    const key = [...keyColumns.map((c) => col(s, c)), ifNull(col(s, "note"), "")];
    const k = groupKey(key);
    let g = groups.get(k);
    if (!g) groups.set(k, (g = { key, rows: [] }));
    g.rows.push(s);
  }
  const text = (v: StoredValue) => (v === null ? null : String(v));
  const concat = (values: StoredValue[]) => {
    const texts = values.map(text).filter((t) => t !== null);
    return texts.length === 0 ? null : texts.join(",");
  };
  const rows = [...groups.values()]
    .filter((g) => g.rows.length > 1)
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i++) {
        const c = compareStored(a.key[i] ?? null, b.key[i] ?? null);
        if (c !== 0) return c;
      }
      return 0;
    })
    .map(({ rows: group }) => ({
      product_id: col(group[0], "product_id"),
      total_amount: sum(group.map((s) => col(s, "amount"))),
      stock_id_to_keep: min(group.map((s) => col(s, "stock_id"))),
      id_to_keep: max(group.map((s) => col(s, "id"))),
      id_group: concat(group.map((s) => col(s, "id"))),
      stock_id_group: concat(group.map((s) => col(s, "stock_id"))),
      id: col(group[group.length - 1], "id"),
    }));
  return output(rows);
}

// --- stock_missing_products ------------------------------------------------------------------------

/** `stock_missing_products`, stored values. */
export async function stockMissingProductsRaw(source: Repository | StockData): Promise<Row[]> {
  const d = data(source);
  const products = await d.table("products");
  const current = await stockCurrentRaw(d);
  const product = byId(products);
  const resolved = productsResolved(products);
  const hasSubProducts = (p: Raw) =>
    products.some((c) => sqlEquals(col(c, "parent_product_id"), col(p, "id")));
  const currentOf = (productId: StoredValue) => {
    const matches = current.filter((s) => sqlEquals(productId, s.product_id));
    return matches.length === 0 ? [undefined] : matches;
  };
  const notZero = (v: StoredValue) => v !== null && !sqlEquals(v, 0);
  const activeOrZero = (p: Raw) => is(ifNull(col(p, "active"), 0), 1);
  const missing = (
    minAmount: StoredValue,
    p: Raw,
    sc: readonly (StockCurrentRaw | undefined)[],
    amountColumn: "amount" | "amount_aggregated",
    openedColumn: "amount_opened" | "amount_opened_aggregated",
  ) => {
    const amount = ifNull(sum(sc.map((s) => s?.[amountColumn] ?? null)), 0);
    const opened = is(col(p, "treat_opened_as_out_of_stock"), 1)
      ? ifNull(sum(sc.map((s) => s?.[openedColumn] ?? null)), 0)
      : 0;
    const m = num(minAmount);
    return m === null ? null : m - amount + opened;
  };
  const partly = (sc: readonly (StockCurrentRaw | undefined)[]) =>
    gtZero(ifNull(sum(sc.map((s) => s?.amount ?? null)), 0)) ? 1 : 0;

  const rows: Row[] = [];
  // Products without sub products whose amounts are not cumulated.
  for (const p of products) {
    if (!notZero(col(p, "min_stock_amount"))) continue;
    if (!is(col(p, "cumulate_min_stock_amount_of_sub_products"), 0)) continue;
    if (hasSubProducts(p) || col(p, "parent_product_id") !== null || !activeOrZero(p)) continue;
    const sc = currentOf(col(p, "id"));
    rows.push({
      id: col(p, "id"),
      name: col(p, "name"),
      amount_missing: missing(col(p, "min_stock_amount"), p, sc, "amount", "amount_opened"),
      is_partly_in_stock: partly(sc),
    });
  }
  // Parents cumulating their sub products, and sub products not cumulated into their parent.
  const joins = (cumulate: 0 | 1) => {
    const groups = new Map<
      string,
      { p: Raw; subP: Raw; mins: StoredValue[]; sc: (StockCurrentRaw | undefined)[] }
    >();
    for (const p of [...products].sort((a, b) => compareStored(col(a, "id"), col(b, "id")))) {
      if (!is(col(p, "cumulate_min_stock_amount_of_sub_products"), cumulate) || !activeOrZero(p))
        continue;
      for (const pr of resolved.filter((r) => sqlEquals(col(p, "id"), r.parent))) {
        const subP = product(pr.sub);
        if (!subP || !notZero(col(subP, "min_stock_amount"))) continue;
        const groupId = cumulate === 1 ? col(p, "id") : col(subP, "id");
        const key = groupKey([groupId]);
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { p, subP, mins: [], sc: [] }));
        for (const s of currentOf(pr.sub)) {
          g.mins.push(col(subP, "min_stock_amount"));
          g.sc.push(s);
        }
      }
    }
    return [...groups.values()];
  };
  for (const g of joins(1)) {
    rows.push({
      id: col(g.p, "id"),
      name: col(g.p, "name"),
      amount_missing: missing(
        sum(g.mins),
        g.p,
        g.sc,
        "amount_aggregated",
        "amount_opened_aggregated",
      ),
      is_partly_in_stock: partly(g.sc),
    });
  }
  for (const g of joins(0)) {
    rows.push({
      id: col(g.subP, "id"),
      name: col(g.subP, "name"),
      amount_missing: missing(
        sum(g.mins),
        g.p,
        g.sc,
        "amount_aggregated",
        "amount_opened_aggregated",
      ),
      is_partly_in_stock: partly(g.sc),
    });
  }
  return union(rows, ["id", "name", "amount_missing", "is_partly_in_stock"])
    .filter((r) => gtZero(r.amount_missing ?? null))
    .sort((a, b) => compareStored(a.id ?? null, b.id ?? null));
}

/** The view `stock_missing_products`. */
export async function computeStockMissingProducts(source: Repository | StockData): Promise<Row[]> {
  return output(await stockMissingProductsRaw(source));
}

// --- products_volatile_status ----------------------------------------------------------------------

/** Inputs of `products_volatile_status` that legacy reads from SQLite functions. */
export interface VolatileStatusInput {
  /** `datetime('now', 'localtime')`, `YYYY-MM-DD HH:MM:SS`. */
  readonly now: string;
  /** `grocy_user_setting('stock_due_soon_days')`. */
  readonly dueSoonDays: unknown;
}

/** The view `products_volatile_status`. */
export async function computeProductsVolatileStatus(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<Row[]> {
  const d = data(source);
  const products = await d.table("products");
  const current = await stockCurrentRaw(d);
  const missing = await stockMissingProductsRaw(d);
  const now = julianDay(input.now);
  const dueSoonDays = castInt(input.dueSoonDays);
  const rows: Row[] = [];
  for (const p of products) {
    const id = col(p, "id");
    const scs = current.filter((s) => sqlEquals(id, s.product_id));
    const smps = missing.filter((m) => sqlEquals(id, m.id ?? null));
    for (const sc of scs.length === 0 ? [undefined] : scs) {
      const bbd = julianDay(sc?.best_before_date ?? null);
      const diff = bbd === null || now === null ? null : bbd - now;
      let status: string;
      if (diff !== null && diff < 0) status = is(col(p, "due_type"), 1) ? "overdue" : "expired";
      else status = diff !== null && diff < dueSoonDays ? "due_soon" : "ok";
      for (const smp of smps.length === 0 ? [undefined] : smps) {
        rows.push({
          id: -1,
          product_id: id,
          product_name: col(p, "name"),
          current_due_status: status,
          is_currently_below_min_stock_amount: smp && smp.id !== null ? 1 : 0,
        });
      }
    }
  }
  return output(rows);
}

// --- products_current_substitutions ----------------------------------------------------------------

/** The view `products_current_substitutions`. */
export async function computeProductsCurrentSubstitutions(
  source: Repository | StockData,
): Promise<Row[]> {
  const d = data(source);
  const products = await d.table("products");
  const current = await stockCurrentRaw(d);
  const nextUse = await stockNextUseRaw(d);
  const resolved = productsResolved(products);
  const product = byId(products);
  const hasSubProducts = (id: StoredValue) =>
    products.some((c) => sqlEquals(col(c, "parent_product_id"), id));

  const nextSubProduct = (parentId: StoredValue): StoredValue => {
    const candidates: Row[] = [];
    for (const pr of resolved) {
      if (
        !sqlEquals(pr.parent, parentId) ||
        !(pr.parent !== null && pr.sub !== null && !sqlEquals(pr.parent, pr.sub))
      )
        continue;
      candidates.push(...nextUse.filter((s) => sqlEquals(pr.sub, s.product_id ?? null)));
    }
    candidates.sort(
      (a, b) =>
        compareStored(b.priority ?? null, a.priority ?? null) ||
        compareStored(b.open ?? null, a.open ?? null) ||
        compareStored(a.best_before_date ?? null, b.best_before_date ?? null) ||
        compareStored(a.purchased_date ?? null, b.purchased_date ?? null),
    );
    return candidates[0]?.product_id ?? null;
  };

  const rows: Row[] = [];
  for (const p of [...products].sort((a, b) => compareStored(col(a, "id"), col(b, "id")))) {
    for (const pr of resolved.filter((r) => sqlEquals(col(p, "id"), r.parent))) {
      const pSub = product(pr.sub);
      if (!pSub || !hasSubProducts(col(pSub, "id"))) continue;
      for (const sc of current.filter((s) => sqlEquals(col(pSub, "id"), s.product_id))) {
        const id = col(pSub, "id");
        rows.push({
          "-1": -1,
          parent_product_id: id,
          product_id_effective: is(ifNull(sc.amount, 0), 0) ? nextSubProduct(id) : id,
        });
      }
    }
  }
  return output(rows);
}

// --- uihelper_stock_entries ------------------------------------------------------------------------

/** The view `uihelper_stock_entries` (`s.*` then `products_view` columns; duplicates get `:1`). */
export async function computeUihelperStockEntries(
  source: Repository | StockData,
  productsView: readonly Record<string, unknown>[],
  columns: readonly string[],
): Promise<Record<string, unknown>[]> {
  const d = data(source);
  const stock = await d.table("stock");
  const rows: Record<string, unknown>[] = [];
  const productColumns = columns.slice(STOCK_COLUMNS.length);
  for (const s of stock) {
    for (const p of productsView.filter((v) => sqlEquals(col(s, "product_id"), col(v, "id")))) {
      const row: Record<string, unknown> = {};
      for (const c of STOCK_COLUMNS) row[c] = out(col(s, c));
      for (const c of productColumns) row[c] = p[c.replace(/:1$/, "")] ?? null;
      rows.push(row);
    }
  }
  return rows;
}

// --- uihelper_stock_current_overview ---------------------------------------------------------------

/** The view `uihelper_stock_current_overview`. */
export async function computeUihelperStockCurrentOverview(
  source: Repository | StockData,
  productsView: readonly Record<string, unknown>[],
): Promise<Row[]> {
  const d = data(source);
  const products = await d.table("products");
  const current = await stockCurrentRaw(d);
  const missing = await stockMissingProductsRaw(d);
  const product = byId(products);
  const location = byId(await d.table("locations"));
  const unit = byId(await d.table("quantity_units"));
  const group = byId(await d.table("product_groups"));
  const store = byId(await d.table("shopping_locations"));
  const shoppingList = await d.table("shopping_list");
  const lastPurchased = await d.table("cache__products_last_purchased");
  const averagePrice = await d.table("cache__products_average_price");
  const barcodes = await d.barcodesCommaSeparated();

  const currentIds = current.map((s) => s.product_id);
  const missingIds = missing.map((m) => m.id ?? null);
  const inList = (ids: StoredValue[], id: StoredValue) => ids.some((x) => sqlEquals(x, id));
  const placeholder = (id: StoredValue, dueType: StoredValue, flag: 0 | 1): Row => ({
    product_id: id,
    amount: 0,
    amount_aggregated: 0,
    value: 0,
    best_before_date: null,
    amount_opened: 0,
    amount_opened_aggregated: 0,
    is_aggregated_amount: 0,
    due_type: dueType,
    is_in_stock_or_below_min_stock: flag,
  });
  const sc: Row[] = [
    ...current
      .filter((s) => s.best_before_date !== null)
      .map((s) => ({ ...s, is_in_stock_or_below_min_stock: 1 })),
  ];
  for (const m of missing) {
    const p = product(m.id ?? null);
    if (!p || inList(currentIds, m.id ?? null)) continue;
    sc.push(placeholder(m.id ?? null, col(p, "due_type"), 1));
  }
  for (const p of products) {
    if (!is(col(p, "active"), 1)) continue;
    const id = col(p, "id");
    if (inList(currentIds, id) || inList(missingIds, id)) continue;
    sc.push(placeholder(id, col(p, "due_type"), 0));
  }
  const scRows = union(sc, [...STOCK_CURRENT_COLUMNS, "is_in_stock_or_below_min_stock"]);

  const pv = (v: Record<string, unknown>, c: string): StoredValue => {
    const x = v[c];
    return x === undefined ? null : (x as StoredValue);
  };
  const matches = (rows: readonly Raw[], column: string, id: StoredValue) =>
    rows.filter((r) => sqlEquals(col(r, column), id));
  const leftJoin = <T>(rows: T[]): (T | undefined)[] => (rows.length === 0 ? [undefined] : rows);

  const rows: Row[] = [];
  for (const s of scRows) {
    const productId = s.product_id ?? null;
    for (const p of productsView.filter((v) => sqlEquals(productId, pv(v, "id")))) {
      if (!is(pv(p, "hide_on_stock_overview"), 0)) continue;
      const l = location(pv(p, "location_id"));
      const quStock = unit(pv(p, "qu_id_stock"));
      const quPurchase = unit(pv(p, "qu_id_purchase"));
      const quConsume = unit(pv(p, "qu_id_consume"));
      const quPrice = unit(pv(p, "qu_id_price"));
      if (!l || !quStock || !quPurchase || !quConsume || !quPrice) continue;
      const pg = group(pv(p, "product_group_id"));
      const sl = store(pv(p, "shopping_location_id"));
      const parent = product(pv(p, "parent_product_id"));
      for (const plp of leftJoin(matches(lastPurchased, "product_id", productId))) {
        for (const pap of leftJoin(matches(averagePrice, "product_id", productId))) {
          for (const pbcs of leftJoin(
            barcodes.filter((b) => sqlEquals(productId, col(b, "product_id"))),
          )) {
            rows.push({
              id: pv(p, "id"),
              amount_opened: s.amount_opened ?? null,
              tare_weight: pv(p, "tare_weight"),
              enable_tare_weight_handling: pv(p, "enable_tare_weight_handling"),
              amount: s.amount ?? null,
              value: s.value ?? null,
              product_id: productId,
              best_before_date: ifNull(s.best_before_date ?? null, "2888-12-31"),
              product_missing: inList(missingIds, productId) ? 1 : 0,
              product_name: pv(p, "name"),
              product_group_name: col(pg, "name"),
              default_store_name: col(sl, "name"),
              on_shopping_list: shoppingList.some((x) => sqlEquals(col(x, "product_id"), productId))
                ? 1
                : 0,
              qu_stock_name: col(quStock, "name"),
              qu_stock_name_plural: col(quStock, "name_plural"),
              qu_purchase_name: col(quPurchase, "name"),
              qu_purchase_name_plural: col(quPurchase, "name_plural"),
              qu_consume_name: col(quConsume, "name"),
              qu_consume_name_plural: col(quConsume, "name_plural"),
              qu_price_name: col(quPrice, "name"),
              qu_price_name_plural: col(quPrice, "name_plural"),
              is_aggregated_amount: s.is_aggregated_amount ?? null,
              amount_opened_aggregated: s.amount_opened_aggregated ?? null,
              amount_aggregated: s.amount_aggregated ?? null,
              product_calories: pv(p, "calories"),
              calories: mul(s.amount ?? null, pv(p, "calories")),
              calories_aggregated: mul(s.amount_aggregated ?? null, pv(p, "calories")),
              quick_consume_amount: pv(p, "quick_consume_amount"),
              quick_consume_amount_qu_consume: div(
                pv(p, "quick_consume_amount"),
                pv(p, "qu_factor_consume_to_stock"),
              ),
              quick_open_amount: pv(p, "quick_open_amount"),
              quick_open_amount_qu_consume: div(
                pv(p, "quick_open_amount"),
                pv(p, "qu_factor_consume_to_stock"),
              ),
              due_type: pv(p, "due_type"),
              last_purchased: col(plp, "purchased_date"),
              last_price: col(plp, "price"),
              average_price: col(pap, "price"),
              min_stock_amount: pv(p, "min_stock_amount"),
              product_barcodes: pbcs ? col(pbcs, "barcodes") : null,
              product_description: pv(p, "description"),
              product_default_location_name: col(l, "name"),
              parent_product_id: col(parent, "id"),
              parent_product_name: col(parent, "name"),
              product_picture_file_name: pv(p, "picture_file_name"),
              product_no_own_stock: pv(p, "no_own_stock"),
              product_qu_factor_purchase_to_stock: pv(p, "qu_factor_purchase_to_stock"),
              product_qu_factor_price_to_stock: pv(p, "qu_factor_price_to_stock"),
              is_in_stock_or_below_min_stock: s.is_in_stock_or_below_min_stock ?? null,
              disable_open: pv(p, "disable_open"),
            });
          }
        }
      }
    }
  }
  return output(rows);
}
