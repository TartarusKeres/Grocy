// Owner WP: P5-11
import "server-only";

import { selectPluralForm } from "@/i18n";
import { formatQuantityAmount, formatTimeago, type FormatOptions } from "@/lib/format";
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { phpFilterInt } from "@/server/services/stock/bookings-api";
import {
  getSpendingsReport,
  getStockJournal,
  getStockJournalSummary,
} from "@/server/services/stock/history";
import { getUsersAsDto } from "@/server/services/users";

import { monthRange } from "../date-ranges";
import type {
  JournalSummaryData,
  JournalSummaryRow,
  NamedOption,
  SpendingsData,
  SpendingsGroupBy,
  StockJournalData,
  StockJournalRow,
} from "../types";

type Value = number | string | null | undefined;
type SearchParams = Record<string, string | string[] | undefined>;

/** A single query parameter (repeated parameters: the last one, like PHP). */
function param(sp: SearchParams, name: string): string | undefined {
  const value = sp[name];
  return Array.isArray(value) ? value.at(-1) : value;
}

const text = (value: Value): string => (value === null || value === undefined ? "" : String(value));
const num = (value: Value): number => (value === null || value === undefined ? 0 : Number(value));
const nullableNum = (value: Value): number | null =>
  value === null || value === undefined || value === "" ? null : Number(value);

/** SQLite `COLLATE NOCASE` (ASCII case folding). */
function byNameNoCase(a: NamedOption, b: NamedOption): number {
  const fold = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const x = fold(a.name);
  const y = fold(b.name);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** `<amount> <unit name>` like `{{ amount }} {{ $__n(amount, qu_name, qu_name_plural, true) }}`. */
function amountText(amount: Value, quName: Value, quNamePlural: Value, opts: FormatOptions) {
  const unit = selectPluralForm(num(amount), text(quName), text(quNamePlural));
  return `${formatQuantityAmount(num(amount), opts)} ${unit}`.trim();
}

async function activeProducts(ctx: RequestContext): Promise<NamedOption[]> {
  const rows = await createRepository(ctx).find("products", { active: 1 });
  return rows.map((p) => ({ id: p.id, name: text(p.name) })).sort(byNameNoCase);
}

async function userOptions(ctx: RequestContext): Promise<NamedOption[]> {
  const users = await getUsersAsDto(ctx);
  return users.map((u) => ({ id: u.id ?? 0, name: text(u.display_name) }));
}

/** Port of StockController::Journal (`months`, `product`, `embedded` query parameters). */
export async function loadStockJournal(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<StockJournalData> {
  const monthsParam = param(sp, "months");
  const productParam = param(sp, "product");
  const months = phpFilterInt(monthsParam) ? Number(monthsParam!.trim()) : undefined;
  const productId = phpFilterInt(productParam) ? Number(productParam!.trim()) : undefined;

  const [entries, opts, products, locations, users] = await Promise.all([
    getStockJournal(ctx, { months, productId }),
    getFormatOptions(ctx),
    activeProducts(ctx),
    createRepository(ctx).find("locations"),
    userOptions(ctx),
  ]);
  const now = ctx.clock.now();

  const rows: StockJournalRow[] = entries.map((r) => ({
    id: num(r.id),
    correlation_id:
      r.correlation_id === null || r.correlation_id === "" ? null : text(r.correlation_id),
    undone: num(r.undone) === 1,
    undone_on: num(r.undone) === 1 ? formatTimeago(text(r.undone_timestamp) || null, now) : null,
    product_id: num(r.product_id),
    product_name: text(r.product_name),
    amount: num(r.amount),
    amount_text: amountText(r.amount, r.qu_name, r.qu_name_plural, opts),
    row_created_timestamp: text(r.row_created_timestamp),
    time: formatTimeago(text(r.row_created_timestamp), now),
    transaction_type: text(r.transaction_type),
    spoiled: num(r.spoiled) === 1,
    location_id: nullableNum(r.location_id),
    location_name: text(r.location_name),
    user_display_name: text(r.user_display_name),
    note: text(r.note),
  }));

  return {
    rows,
    products,
    locations: locations.map((l) => ({ id: l.id, name: text(l.name) })).sort(byNameNoCase),
    users,
    months: months === undefined ? "6" : String(months),
    productId: productId === undefined ? "" : String(productId),
    embedded: sp.embedded !== undefined,
    features: {
      locationTracking: ctx.config.isFeatureEnabled("STOCK_LOCATION_TRACKING"),
      shoppingList: ctx.config.isFeatureEnabled("SHOPPINGLIST"),
      recipes: ctx.config.isFeatureEnabled("RECIPES"),
    },
  };
}

/** `where('x', value)` on an integer column: SQLite compares a numeric text as a number. */
function intFilter(value: string | undefined): number | undefined | null {
  if (value === undefined) return undefined;
  const n = Number(value.trim());
  return value.trim() !== "" && Number.isFinite(n) ? n : null;
}

/** Port of StockController::JournalSummary (`product_id`, `user_id`, `transaction_type`). */
export async function loadJournalSummary(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<JournalSummaryData> {
  const productId = intFilter(param(sp, "product_id"));
  const userId = intFilter(param(sp, "user_id"));
  const transactionType = param(sp, "transaction_type");
  // A non-numeric id matches no integer column.
  const impossible = productId === null || userId === null;

  const [entries, opts, products, users] = await Promise.all([
    impossible
      ? Promise.resolve([])
      : getStockJournalSummary(ctx, {
          productId: productId ?? undefined,
          userId: userId ?? undefined,
          transactionType,
        }),
    getFormatOptions(ctx),
    activeProducts(ctx),
    userOptions(ctx),
  ]);

  const rows: JournalSummaryRow[] = entries.map((r) => ({
    key: `${text(r.user_id)}|${text(r.product_id)}|${text(r.transaction_type)}`,
    product_id: num(r.product_id),
    product_name: text(r.product_name),
    transaction_type: text(r.transaction_type),
    user_id: num(r.user_id),
    user_display_name: text(r.user_display_name),
    amount: num(r.amount),
    amount_text: amountText(r.amount, r.qu_name, r.qu_name_plural, opts),
  }));
  return { rows, products, users, embedded: sp.embedded !== undefined };
}

const GROUP_BY: readonly SpendingsGroupBy[] = ["product", "productgroup", "store"];

/** Port of StockReportsController::Spendings (`start_date`, `end_date`, `group-by`, `product-group`). */
export async function loadSpendings(ctx: RequestContext, sp: SearchParams): Promise<SpendingsData> {
  const startDate = param(sp, "start_date");
  const endDate = param(sp, "end_date");
  const groupByParam = param(sp, "group-by");
  const groupBy: SpendingsGroupBy = GROUP_BY.includes(groupByParam as SpendingsGroupBy)
    ? (groupByParam as SpendingsGroupBy)
    : "product";
  const productGroup = param(sp, "product-group");

  const [metrics, groups, formatOptions] = await Promise.all([
    getSpendingsReport(ctx, { startDate, endDate, groupBy, productGroup }),
    createRepository(ctx).find("product_groups", { active: 1 }),
    getFormatOptions(ctx),
  ]);

  const today = ctx.clock.today();
  const month = monthRange(today);
  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  return {
    rows: metrics.map((m, index) => ({
      key: `${index}|${text(m.id)}`,
      name: m.name === null || m.name === "" ? null : text(m.name),
      total: num(m.total),
      group_name:
        m.group_name === null || m.group_name === undefined || m.group_name === ""
          ? null
          : text(m.group_name),
    })),
    groupBy,
    productGroups: groups.map((g) => ({ id: g.id, name: text(g.name) })).sort(byNameNoCase),
    selectedGroup: productGroup === undefined || productGroup === "all" ? "" : productGroup,
    // The picker shows the query dates, else the current month (legacy moment defaults).
    startDate: startDate !== undefined && isoDate.test(startDate) ? startDate : month.start,
    endDate: endDate !== undefined && isoDate.test(endDate) ? endDate : month.end,
    today,
    formatOptions,
  };
}
