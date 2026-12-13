// Owner WP: P2-06
import "server-only";

import { NotFoundError, type RequestContext, type TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { StockData } from "@/server/services/stock/queries";
import { col, groupKey, mul, out, sum, type Raw } from "@/server/services/stock/queries/sql";

import {
  computeUihelperStockJournal,
  computeUihelperStockJournalSummary,
  historyScope,
  productsPriceHistoryRaw,
} from "./views";

type Row = Record<string, StoredValue>;

/** Stable sort (Array.prototype.sort is stable) by `compare`. */
const sorted = <T>(rows: readonly T[], compare: (a: T, b: T) => number): T[] =>
  [...rows].sort(compare);

/** SQL `ORDER BY x COLLATE NOCASE` (ASCII case folding; NULL first). */
function compareNoCase(a: StoredValue, b: StoredValue): number {
  const fold = (v: StoredValue) =>
    typeof v === "string" ? v.replace(/[A-Z]/g, (c) => c.toLowerCase()) : v;
  return compareStored(fold(a), fold(b));
}

// --- price history -------------------------------------------------------------------------------

export interface PriceHistoryEntry {
  date: StoredValue;
  price: StoredValue;
  shopping_location: TableRow<"shopping_locations"> | null;
}

/** Port of StockService::GetProductPriceHistory (newest purchase first). */
export async function getProductPriceHistory(
  ctx: RequestContext,
  productId: number,
): Promise<PriceHistoryEntry[]> {
  const repository = createRepository(ctx);
  if (!(await repository.findOne("products", { id: productId, active: 1 }))) {
    // services/StockService.php:878
    throw new NotFoundError("Product does not exist or is inactive");
  }
  const shoppingLocations = await repository.find("shopping_locations");
  const raw = createRepository(ctx, { raw: true });
  const scope = await historyScope(raw);
  const rows = sorted(
    productsPriceHistoryRaw(scope).filter((r) => sqlEquals(r.product_id ?? null, productId)),
    (a, b) => compareStored(b.purchased_date ?? null, a.purchased_date ?? null),
  );
  return rows.map((r) => ({
    date: out(r.purchased_date ?? null),
    price: out(r.price ?? null),
    // FindObjectInArrayByPropertyValue: loose `==`, first match.
    shopping_location:
      r.shopping_location_id === null || r.shopping_location_id === ""
        ? null
        : (shoppingLocations.find((l) => String(l.id) === String(r.shopping_location_id)) ?? null),
  }));
}

// --- journal -------------------------------------------------------------------------------------

/** SQLite `DATE(date, '-N months')` (day overflow rolls into the next month, like SQLite). */
export function subtractMonths(date: string, months: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(2000, 0, 1));
  t.setUTCFullYear(y, m - 1 - months, d);
  const year = t.getUTCFullYear();
  const pad = (n: number, w = 2) => String(Math.abs(n)).padStart(w, "0");
  return `${year < 0 ? "-" : ""}${pad(year, 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export interface StockJournalFilter {
  /** Rows created in the last N months (legacy query parameter `months`, default 6). */
  months?: number;
  /** Only this product (legacy query parameter `product`). */
  productId?: number;
}

/**
 * The rows of the stock journal page (port of StockController::Journal's query):
 * `uihelper_stock_journal` rows created after today minus `months` months, newest first.
 */
export async function getStockJournal(
  ctx: RequestContext,
  filter: StockJournalFilter = {},
): Promise<Row[]> {
  const since = subtractMonths(ctx.clock.today(), filter.months ?? 6);
  const rows = (await computeUihelperStockJournal(createRepository(ctx, { raw: true }))).filter(
    (r) =>
      compareStored(r.row_created_timestamp ?? null, since) > 0 &&
      r.row_created_timestamp !== null &&
      (filter.productId === undefined || sqlEquals(r.product_id ?? null, filter.productId)),
  );
  return sorted(rows, (a, b) =>
    compareStored(b.row_created_timestamp ?? null, a.row_created_timestamp ?? null),
  );
}

export interface StockJournalSummaryFilter {
  productId?: number;
  userId?: number;
  transactionType?: string;
}

/** The rows of the journal summary page (port of StockController::JournalSummary's query). */
export async function getStockJournalSummary(
  ctx: RequestContext,
  filter: StockJournalSummaryFilter = {},
): Promise<Row[]> {
  const rows = await computeUihelperStockJournalSummary(createRepository(ctx, { raw: true }));
  return rows.filter(
    (r) =>
      (filter.productId === undefined || sqlEquals(r.product_id ?? null, filter.productId)) &&
      (filter.userId === undefined || sqlEquals(r.user_id ?? null, filter.userId)) &&
      (filter.transactionType === undefined ||
        sqlEquals(r.transaction_type ?? null, filter.transactionType)),
  );
}

// --- spendings report ----------------------------------------------------------------------------

export type SpendingsGroupBy = "product" | "productgroup" | "store";

export interface SpendingsFilter {
  /** Both dates (`YYYY-MM-DD`) or neither (default: from the start of the current month). */
  startDate?: string;
  endDate?: string;
  groupBy?: SpendingsGroupBy;
  /** Only with `groupBy: "product"`: `"all"`, `"ungrouped"` or a product group id. */
  productGroup?: string;
}

export interface SpendingsRow {
  id: StoredValue;
  name: StoredValue;
  group_id?: StoredValue;
  group_name?: StoredValue;
  total: number | null;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Port of the raw SQL in StockReportsController::Spendings. */
export async function getSpendingsReport(
  ctx: RequestContext,
  filter: SpendingsFilter = {},
): Promise<SpendingsRow[]> {
  const d = new StockData(createRepository(ctx, { raw: true }));
  const history = productsPriceHistoryRaw(await historyScope(d));
  const products = await d.table("products");
  const groups = await d.table("product_groups");
  const stores = await d.table("shopping_locations");
  const find = (rows: readonly Raw[], id: StoredValue) =>
    id === null ? undefined : rows.find((r) => sqlEquals(col(r, "id"), id));

  const ranged =
    filter.startDate !== undefined &&
    filter.endDate !== undefined &&
    ISO_DATE.test(filter.startDate) &&
    ISO_DATE.test(filter.endDate);
  const startOfMonth = `${ctx.clock.today().slice(0, 8)}01`;
  const inRange = (date: StoredValue) =>
    date !== null &&
    (ranged
      ? compareStored(date, filter.startDate!) >= 0 && compareStored(date, filter.endDate!) <= 0
      : compareStored(date, startOfMonth) >= 0);

  const groupBy: SpendingsGroupBy = filter.groupBy ?? "product";
  const productGroup = filter.productGroup;
  const groupFilter =
    groupBy !== "product" || productGroup === undefined || productGroup === "all"
      ? undefined
      : productGroup === "ungrouped"
        ? null
        : /^[+-]?\d+$/.test(productGroup.trim())
          ? Number(productGroup)
          : undefined;

  const totals = new Map<string, { row: SpendingsRow; values: StoredValue[] }>();
  for (const h of history) {
    if (sqlEquals(h.transaction_type ?? null, "self-production")) continue;
    if (!inRange(h.purchased_date ?? null)) continue;
    const p = find(products, h.product_id ?? null);
    if (!p) continue;
    const pg = find(groups, col(p, "product_group_id"));
    if (groupFilter === null && pg) continue;
    if (typeof groupFilter === "number" && !(pg && sqlEquals(col(pg, "id"), groupFilter))) continue;

    let key: StoredValue[];
    let row: SpendingsRow;
    if (groupBy === "product") {
      key = [col(p, "id"), col(p, "name"), col(pg, "id"), col(pg, "name")];
      row = {
        id: col(p, "id"),
        name: col(p, "name"),
        group_id: col(pg, "id"),
        group_name: col(pg, "name"),
        total: null,
      };
    } else if (groupBy === "productgroup") {
      key = [col(pg, "id"), col(pg, "name")];
      row = { id: col(pg, "id"), name: col(pg, "name"), total: null };
    } else {
      const store = find(stores, h.shopping_location_id ?? null);
      key = [col(store, "id"), col(store, "name")];
      row = { id: col(store, "id"), name: col(store, "name"), total: null };
    }
    const k = groupKey(key);
    let t = totals.get(k);
    if (!t) totals.set(k, (t = { row, values: [] }));
    t.values.push(mul(h.amount ?? null, h.price ?? null));
  }
  const rows = [...totals.values()].map(({ row, values }) => {
    const result: SpendingsRow = { ...row, total: sum(values) };
    for (const key of ["id", "name", "group_id", "group_name"] as const) {
      if (key in result) result[key] = out(result[key] ?? null);
    }
    return result;
  });
  return sorted(rows, (a, b) => compareNoCase(a.name, b.name));
}
