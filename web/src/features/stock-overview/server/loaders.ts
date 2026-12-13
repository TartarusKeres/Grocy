// Owner WP: P5-07
import "server-only";

import { selectPluralForm } from "@/i18n";
import {
  formatCurrency,
  formatQuantityAmount,
  formatTimeago,
  type FormatOptions,
} from "@/lib/format";
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";
import { phpIsNumeric } from "@/server/services/stock/api";
import { addDays } from "@/server/services/stock/bookings/common/dates";
import {
  getCurrentStock,
  getCurrentStockLocationContent,
  getCurrentStockLocations,
  getDueProducts,
  getExpiredProducts,
  getMissingProducts,
} from "@/server/services/stock/queries";

import type {
  LocationContentSheetData,
  NamedOption,
  StockEntriesData,
  StockEntryFormData,
  StockEntryRow,
  StockOverviewData,
  StockOverviewFeatures,
  StockOverviewRow,
  StockRowTone,
  StockSettingsData,
  StockStatus,
} from "../types";

type Value = unknown;
type Raw = Readonly<Record<string, unknown>>;
type SearchParams = Record<string, string | string[] | undefined>;

/** A single query parameter (repeated parameters: the last one, like PHP). */
function param(sp: SearchParams, name: string): string | undefined {
  const value = sp[name];
  return Array.isArray(value) ? value.at(-1) : value;
}

const text = (value: Value): string =>
  value === null || value === undefined ? "" : String(value as string | number);
const num = (value: Value): number =>
  value === null || value === undefined || value === "" ? 0 : Number(value);
const nullableNum = (value: Value): number | null =>
  value === null || value === undefined || value === "" ? null : Number(value);
const truthy = (value: Value): boolean =>
  value === true || value === 1 || value === "1" || value === "true";

/** SQLite `ORDER BY name COLLATE NOCASE` (ASCII case folding). */
function byNameNoCase(a: { name: string }, b: { name: string }): number {
  const fold = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const x = fold(a.name);
  const y = fold(b.name);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** Active rows of a table as `{id, name}` options, by name. */
async function activeOptions(
  ctx: RequestContext,
  table: "locations" | "product_groups" | "quantity_units" | "shopping_locations" | "products",
): Promise<NamedOption[]> {
  const rows = (await createRepository(ctx).find(table, { active: 1 })) as unknown as Raw[];
  return rows.map((r) => ({ id: num(r.id), name: text(r.name) })).sort(byNameNoCase);
}

function features(ctx: RequestContext): StockOverviewFeatures {
  const on = (flag: Parameters<RequestContext["config"]["isFeatureEnabled"]>[0]) =>
    ctx.config.isFeatureEnabled(flag);
  return {
    dueDateTracking: on("STOCK_BEST_BEFORE_DATE_TRACKING"),
    priceTracking: on("STOCK_PRICE_TRACKING"),
    locationTracking: on("STOCK_LOCATION_TRACKING"),
    openedTracking: on("STOCK_PRODUCT_OPENED_TRACKING"),
    shoppingList: on("SHOPPINGLIST"),
    recipes: on("RECIPES"),
  };
}

/** `<amount> <unit>` like `{{ amount }} {{ $__n(amount, name, name_plural, true) }}`. */
function amountText(amount: number, name: Value, plural: Value, opts: FormatOptions): string {
  return `${formatQuantityAmount(amount, opts)} ${selectPluralForm(amount, text(name), text(plural))}`.trim();
}

/** User setting `stock_due_soon_days` (legacy default 5). */
async function dueSoonDays(ctx: RequestContext): Promise<number> {
  const value = await ctx.userSettings.get("stock_due_soon_days");
  const n = Number(value);
  return value === null || value === "" || !Number.isFinite(n) ? 5 : n;
}

/**
 * Due status of a row, from the legacy Blade conditions: `best_before_date < date('Y-m-d 23:59:59',
 * strtotime('-1 days'))` (text comparison) is overdue (due type 1) or expired (due type 2); before
 * the `+<due soon days>` limit it is due soon. Only rows with stock (`amount > 0`).
 */
function dueStatus(
  bestBeforeDate: string,
  amount: number,
  dueType: number,
  limits: { readonly yesterday: string; readonly soon: string },
): StockStatus | null {
  if (amount <= 0) return null;
  if (bestBeforeDate < limits.yesterday) return dueType === 1 ? "overdue" : "expired";
  if (bestBeforeDate < limits.soon) return "duesoon";
  return null;
}

function dueTone(status: StockStatus | null): StockRowTone {
  if (status === "overdue") return "muted";
  if (status === "expired") return "destructive";
  if (status === "duesoon") return "warning";
  return null;
}

function dueLimits(ctx: RequestContext, days: number) {
  const today = ctx.clock.today();
  return {
    yesterday: `${addDays(today, -1)} 23:59:59`,
    soon: `${addDays(today, days)} 23:59:59`,
  };
}

/** `%1$s per %2$s` price text (price unit) and tooltip (stock unit), or nulls without a price. */
function priceTexts(
  price: Value,
  factorPriceToStock: Value,
  priceUnit: Value,
  stockUnit: Value,
  opts: FormatOptions,
): { text: string | null; title: string | null } {
  if (price === null || price === undefined || price === "" || num(price) === 0) {
    return { text: null, title: null };
  }
  const p = num(price);
  return {
    text: `${formatCurrency(p * num(factorPriceToStock), opts)} per ${text(priceUnit)}`,
    title: `${formatCurrency(p, opts)} per ${text(stockUnit)}`,
  };
}

const hiddenOnOverview = (row: { product?: unknown }) =>
  truthy((row.product as Raw | undefined)?.hide_on_stock_overview);

/** Port of StockController::Overview plus the page's `RefreshStatistics` (computed server side). */
export async function loadStockOverview(ctx: RequestContext): Promise<StockOverviewData> {
  const days = await dueSoonDays(ctx);
  const [showAll, showIcon, opts, overview, stockLocations, locations, productGroups] =
    await Promise.all([
      ctx.userSettings.get("stock_overview_show_all_out_of_stock_products"),
      ctx.userSettings.get("show_icon_on_stock_overview_page_when_product_is_on_shopping_list"),
      getFormatOptions(ctx),
      getReadModel("uihelper_stock_current_overview").query(ctx) as unknown as Promise<Raw[]>,
      getCurrentStockLocations(ctx),
      createRepository(ctx).find("locations") as unknown as Promise<Raw[]>,
      activeOptions(ctx, "product_groups"),
    ]);
  // Sequential: the stock services share request-scoped caches.
  const currentStock = await getCurrentStock(ctx);
  const dueSoon = await getDueProducts(ctx, days, true);
  const overdue = await getDueProducts(ctx, -1);
  const expired = await getExpiredProducts(ctx);
  const missing = await getMissingProducts(ctx);

  const f = features(ctx);
  const now = ctx.clock.now();
  const limits = dueLimits(ctx, days);
  const locationName = new Map(locations.map((l) => [num(l.id), text(l.name)]));

  const rows: StockOverviewRow[] = overview
    .filter((r) => truthy(showAll) || num(r.is_in_stock_or_below_min_stock) === 1)
    .map((r) => {
      const productId = num(r.product_id);
      const amount = num(r.amount);
      const amountAggregated = num(r.amount_aggregated);
      const amountOpenedAggregated = num(r.amount_opened_aggregated);
      const bestBeforeDate = text(r.best_before_date);
      const tare = num(r.enable_tare_weight_handling) === 1;
      const missingProduct = truthy(r.product_missing);
      const due = dueStatus(bestBeforeDate, amount, num(r.due_type), limits);
      const statuses: StockStatus[] = [];
      if (due) statuses.push(due);
      if (amountAggregated > 0) statuses.push("instockX");
      if (missingProduct) statuses.push("belowminstockamount");
      const tone: StockRowTone =
        (f.dueDateTracking ? dueTone(due) : null) ?? (missingProduct ? "info" : null);
      const lastPrice = priceTexts(
        r.last_price,
        r.product_qu_factor_price_to_stock,
        r.qu_price_name,
        r.qu_stock_name,
        opts,
      );
      const averagePrice = priceTexts(
        r.average_price,
        r.product_qu_factor_price_to_stock,
        r.qu_price_name,
        r.qu_stock_name,
        opts,
      );
      const quickConsume = num(r.quick_consume_amount);
      const quickOpen = num(r.quick_open_amount);
      const consumeUnit = text(r.qu_consume_name);
      const isAggregated = num(r.is_aggregated_amount) === 1;
      return {
        product_id: productId,
        product_name: text(r.product_name),
        product_barcodes: text(r.product_barcodes),
        product_group_name: text(r.product_group_name),
        amount_sort: num(r.product_no_own_stock) === 1 ? amountAggregated : amount,
        amount,
        amount_text: amountText(amount, r.qu_stock_name, r.qu_stock_name_plural, opts),
        opened_text:
          num(r.amount_opened) > 0
            ? `${formatQuantityAmount(num(r.amount_opened), opts)} opened`
            : "",
        no_own_stock: num(r.product_no_own_stock) === 1,
        aggregated_text: isAggregated
          ? amountText(amountAggregated, r.qu_stock_name, r.qu_stock_name_plural, opts)
          : null,
        aggregated_opened_text:
          isAggregated && amountOpenedAggregated > 0
            ? `${formatQuantityAmount(amountOpenedAggregated, opts)} opened`
            : null,
        on_shopping_list: truthy(r.on_shopping_list),
        value: num(r.value),
        value_text: formatCurrency(num(r.value), opts),
        best_before_date: bestBeforeDate,
        next_due: formatTimeago(bestBeforeDate === "" ? null : `${bestBeforeDate} 23:59:59`, now, {
          dateOnly: true,
        }),
        location_names: stockLocations
          .filter((l) => num(l.product_id) === productId)
          .map((l) => locationName.get(num(l.location_id)) ?? ""),
        statuses,
        tone,
        calories_per_unit_text: formatQuantityAmount(num(r.product_calories), opts),
        calories_text: formatQuantityAmount(num(r.calories), opts),
        calories: num(r.calories),
        last_purchased: formatTimeago(text(r.last_purchased) || null, now),
        last_price: nullableNum(r.last_price),
        last_price_text: lastPrice.text,
        last_price_title: lastPrice.title,
        average_price: nullableNum(r.average_price),
        average_price_text: averagePrice.text,
        average_price_title: averagePrice.title,
        min_stock_amount: num(r.min_stock_amount),
        min_stock_amount_text: formatQuantityAmount(num(r.min_stock_amount), opts),
        product_description: text(r.product_description),
        parent_product_id: nullableNum(r.parent_product_id),
        parent_product_name: text(r.parent_product_name),
        default_location_name: text(r.product_default_location_name),
        default_store_name: text(r.default_store_name),
        quick_consume_amount: quickConsume,
        quick_consume_label: `${formatQuantityAmount(num(r.quick_consume_amount_qu_consume), opts)} ${consumeUnit}`,
        quick_consume_disabled: amountAggregated < quickConsume || tare,
        consume_all_amount: tare ? num(r.tare_weight) : amount,
        consume_all_disabled: amountAggregated === 0,
        quick_open_amount: quickOpen,
        quick_open_label: `${formatQuantityAmount(num(r.quick_open_amount_qu_consume), opts)} ${consumeUnit}`,
        quick_open_disabled:
          amountAggregated < quickOpen ||
          amountAggregated === amountOpenedAggregated ||
          tare ||
          num(r.disable_open) === 1,
        qu_stock_name: text(r.qu_stock_name),
        qu_stock_name_plural: text(r.qu_stock_name_plural),
        has_aggregated_stock: amountAggregated > 0,
        has_own_stock: amount > 0,
      };
    });

  // `RefreshStatistics`: products not hidden on the overview; the value sums every product.
  const visible = currentStock.filter((s) => !hiddenOnOverview(s));
  const productCount = `${visible.length} ${visible.length === 1 ? "Product" : "Products"}`;
  const totalValue = currentStock.reduce((sum, s) => sum + num(s.value), 0);
  const summary = f.priceTracking
    ? `${productCount}, ${formatCurrency(totalValue, { ...opts, decimalPlacesPricesDisplay: 2 })} total value`
    : productCount;

  return {
    rows,
    summary,
    counts: {
      duesoon: dueSoon.filter((s) => !hiddenOnOverview(s)).length,
      overdue: overdue.filter((s) => !hiddenOnOverview(s)).length,
      expired: expired.filter((s) => !hiddenOnOverview(s)).length,
      belowminstockamount: missing.filter((s) => !hiddenOnOverview(s)).length,
    },
    dueSoonDays: days,
    locations: locations
      .filter((l) => num(l.active) === 1)
      .map((l) => ({ id: num(l.id), name: text(l.name) }))
      .sort(byNameNoCase),
    productGroups,
    showShoppingListIcon: truthy(showIcon),
    energyUnit: String(ctx.config.settings.ENERGY_UNIT),
    features: f,
  };
}

/** Port of StockController::Stockentries (`product`, `embedded` query parameters). */
export async function loadStockEntries(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<StockEntriesData> {
  const days = await dueSoonDays(ctx);
  const [opts, entries, quantityUnits, locations, stores, products] = await Promise.all([
    getFormatOptions(ctx),
    getReadModel("uihelper_stock_entries").query(ctx) as unknown as Promise<Raw[]>,
    createRepository(ctx).find("quantity_units") as unknown as Promise<Raw[]>,
    createRepository(ctx).find("locations") as unknown as Promise<Raw[]>,
    createRepository(ctx).find("shopping_locations") as unknown as Promise<Raw[]>,
    activeOptions(ctx, "products"),
  ]);
  const f = features(ctx);
  const now = ctx.clock.now();
  const limits = dueLimits(ctx, days);
  const byId = (rows: Raw[]) => new Map(rows.map((r) => [num(r.id), r]));
  const qu = byId(quantityUnits);
  const location = byId(locations);
  const store = byId(stores);

  const rows: StockEntryRow[] = entries
    // Legacy `orderBy('product_id')`; the table then sorts by product name.
    .toSorted((a, b) => num(a.product_id) - num(b.product_id))
    .map((e) => {
      const amount = num(e.amount);
      const stockUnit = qu.get(num(e.qu_id_stock));
      const priceUnit = qu.get(num(e.qu_id_price));
      const bestBeforeDate = text(e.best_before_date);
      const due = dueStatus(bestBeforeDate, amount, num(e.due_type), limits);
      const price = nullableNum(e.price);
      const purchasedDate = text(e.purchased_date);
      return {
        id: num(e.id),
        stock_id: text(e.stock_id),
        product_id: num(e.product_id),
        product_name: text(e.name),
        amount,
        amount_text: amountText(amount, stockUnit?.name, stockUnit?.name_plural, opts),
        opened: num(e.open) === 1,
        best_before_date: bestBeforeDate,
        due: formatTimeago(bestBeforeDate === "" ? null : `${bestBeforeDate} 23:59:59`, now, {
          dateOnly: true,
        }),
        location_id: nullableNum(e.location_id),
        location_name: text(location.get(num(e.location_id))?.name),
        store_name: text(store.get(num(e.shopping_location_id))?.name),
        price,
        // Legacy always renders the price cell, also for an empty price ($0.00).
        price_text: `${formatCurrency(num(price) * num(e.qu_factor_price_to_stock), opts)} per ${text(priceUnit?.name)}`,
        price_title: `${formatCurrency(num(price), opts)} per ${text(stockUnit?.name)}`,
        purchased_date: purchasedDate,
        purchased: formatTimeago(purchasedDate === "" ? null : `${purchasedDate} 23:59:59`, now, {
          dateOnly: true,
        }),
        row_created_timestamp: text(e.row_created_timestamp),
        timestamp: formatTimeago(text(e.row_created_timestamp) || null, now),
        note: text(e.note),
        tone: f.dueDateTracking ? dueTone(due) : null,
        open_disabled:
          num(e.open) === 1 ||
          num(e.enable_tare_weight_handling) === 1 ||
          num(e.disable_open) === 1,
        qu_stock_name: text(stockUnit?.name),
        qu_stock_name_plural: text(stockUnit?.name_plural),
      };
    });

  const productParam = param(sp, "product");
  return {
    rows,
    products,
    locations: locations
      .filter((l) => num(l.active) === 1)
      .map((l) => ({ id: num(l.id), name: text(l.name) }))
      .sort(byNameNoCase),
    productId:
      productParam !== undefined && products.some((p) => String(p.id) === productParam.trim())
        ? productParam.trim()
        : "",
    embedded: sp.embedded !== undefined,
    features: f,
  };
}

/** A local path to return to (open redirects are refused). */
function returnTo(value: string | undefined): string {
  return value !== undefined && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/stockentries";
}

/** Port of StockController::StockEntryEditForm; `null` for an unknown entry id. */
export async function loadStockEntryForm(
  ctx: RequestContext,
  entryId: string,
  sp: SearchParams = {},
): Promise<StockEntryFormData | null> {
  if (!phpIsNumeric(entryId)) return null;
  const repo = createRepository(ctx);
  const entry = (await repo.findOne("stock", { id: Number(entryId) })) as unknown as Raw | null;
  if (!entry) return null;
  const [product, locations, shoppingLocations] = await Promise.all([
    repo.findOne("products", { id: num(entry.product_id) }) as unknown as Promise<Raw | null>,
    activeOptions(ctx, "locations"),
    activeOptions(ctx, "shopping_locations"),
  ]);
  const unit = product
    ? ((await repo.findOne("quantity_units", {
        id: num(product.qu_id_stock),
      })) as unknown as Raw | null)
    : null;
  return {
    entry: {
      id: num(entry.id),
      product_id: num(entry.product_id),
      amount: num(entry.amount),
      purchased_date: text(entry.purchased_date),
      best_before_date: text(entry.best_before_date),
      // Legacy `empty($stockEntry->price)`: 0 shows as an empty input.
      price: num(entry.price) === 0 ? null : num(entry.price),
      shopping_location_id: nullableNum(entry.shopping_location_id),
      location_id: nullableNum(entry.location_id),
      note: text(entry.note),
      open: num(entry.open) === 1,
    },
    quStockName: text(unit?.name),
    locations,
    shoppingLocations,
    today: ctx.clock.today(),
    returnTo: returnTo(param(sp, "returnto")),
  };
}

/** Port of StockController::LocationContentSheet (`include_out_of_stock` query parameter). */
export async function loadLocationContentSheet(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<LocationContentSheetData> {
  const includeOutOfStock = sp.include_out_of_stock !== undefined;
  const repo = createRepository(ctx);
  const [opts, content, products, quantityUnits, locations] = await Promise.all([
    getFormatOptions(ctx),
    getCurrentStockLocationContent(ctx, includeOutOfStock),
    repo.find("products", { active: 1 }) as unknown as Promise<Raw[]>,
    repo.find("quantity_units") as unknown as Promise<Raw[]>,
    repo.find("locations") as unknown as Promise<Raw[]>,
  ]);
  const product = new Map(products.map((p) => [num(p.id), p]));
  const qu = new Map(quantityUnits.map((q) => [num(q.id), q]));
  const sheets = locations
    .map((l) => ({ id: num(l.id), name: text(l.name) }))
    .sort(byNameNoCase)
    .map((l) => ({
      ...l,
      rows: content
        .filter((c) => num(c.location_id) === l.id)
        .map((c) => {
          const p = product.get(num(c.product_id));
          const unit = qu.get(num(p?.qu_id_stock));
          const amount = num(c.amount);
          const opened = num(c.amount_opened);
          return {
            product_id: num(c.product_id),
            product_name: text(p?.name),
            amount_text: amountText(amount, unit?.name, unit?.name_plural, opts),
            opened_text: opened > 0 ? `${formatQuantityAmount(opened, opts)} opened` : "",
          };
        }),
    }))
    .filter((l) => l.rows.length > 0);
  return { locations: sheets, includeOutOfStock };
}

/** Port of StockController::StockSettings (select options). */
export async function loadStockSettings(ctx: RequestContext): Promise<StockSettingsData> {
  const [locations, productGroups, quantityUnits] = await Promise.all([
    activeOptions(ctx, "locations"),
    activeOptions(ctx, "product_groups"),
    activeOptions(ctx, "quantity_units"),
  ]);
  return { locations, productGroups, quantityUnits };
}
