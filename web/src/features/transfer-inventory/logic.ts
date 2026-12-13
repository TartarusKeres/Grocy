// Owner WP: P5-10
/**
 * Pure logic of the transfer and inventory pages (ports of `public/viewjs/transfer.js` and
 * `public/viewjs/inventory.js`): option lists, amount limits, messages and prefills.
 */
import { __n, __t } from "@/i18n";
import { formatCurrency, formatQuantityAmount, type FormatOptions } from "@/lib/format";
import { formatDate } from "@/lib/format/date";

import type { BookingLocation } from "./types";

/** A row of `GET stock/products/{id}/locations` (legacy `stock_current_locations`). */
export interface StockLocationRow {
  readonly location_id: number;
  readonly location_name: string;
  readonly location_is_freezer: number;
}

/** The columns of a `GET stock/products/{id}/entries` row the pages need. */
export interface StockEntryRow {
  readonly stock_id: string;
  readonly amount: number;
  readonly location_id: number | null;
  readonly best_before_date: string | null;
  readonly purchased_date: string | null;
  readonly open: number;
  readonly note: string | null;
}

export interface LocationOption {
  readonly value: number;
  readonly label: string;
  readonly isFreezer: boolean;
}

/** Unit names of the product's stock unit (`quantity_unit_stock`). */
export interface UnitNames {
  readonly name: string;
  readonly name_plural: string | null;
}

const unitName = (amount: number, unit: UnitNames) =>
  __n(amount, unit.name, unit.name_plural || unit.name);

// --- transfer ---------------------------------------------------------------------------

/**
 * The "From location" options: the locations where the product has stock, the product's default
 * location marked "(Default location)". `selected`: the default location when it has stock, else
 * the last row (legacy sets the value on every row until it meets the default one).
 */
export function fromLocationOptions(
  rows: readonly StockLocationRow[],
  defaultLocationId: number | null,
): { options: LocationOption[]; selected: number | null } {
  const options = rows.map((r) => ({
    value: Number(r.location_id),
    label:
      Number(r.location_id) === defaultLocationId
        ? `${r.location_name} (${__t("Default location")})`
        : r.location_name,
    isFreezer: Number(r.location_is_freezer) === 1,
  }));
  const hasDefault = options.some((o) => o.value === defaultLocationId);
  return {
    options,
    selected: hasDefault ? defaultLocationId : (options.at(-1)?.value ?? null),
  };
}

/** The "To location" options: every active location except the From location (legacy hides it). */
export function toLocationOptions(
  locations: readonly BookingLocation[],
  fromLocationId: number | null,
): LocationOption[] {
  return locations
    .filter((l) => l.id !== fromLocationId)
    .map((l) => ({ value: l.id, label: l.name, isFreezer: l.is_freezer === 1 }));
}

/** Legacy `moment(date).format("YYYY-MM-DD")` of a stock entry date. */
function entryDate(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

/** Text of a "Use a specific stock item" option. */
export function stockEntryLabel(entry: StockEntryRow): string {
  const open = Number(entry.open) === 1 ? __n(entry.amount, "Opened", "Opened") : __t("Not opened");
  const note = entry.note ? ` ${entry.note}` : "";
  return `${__t(
    "Amount: %1$s; Due on %2$s; Bought on %3$s",
    entry.amount,
    entryDate(entry.best_before_date),
    entryDate(entry.purchased_date),
  )}; ${open}${note}`;
}

/** The stock entries at `locationId` (the options of the specific stock entry select). */
export function entriesAt(
  entries: readonly StockEntryRow[],
  locationId: number | null,
): StockEntryRow[] {
  if (locationId === null) return [];
  return entries.filter((e) => Number(e.location_id) === locationId);
}

/**
 * Maximum of the amount input, in the selected unit: the chosen stock entry's amount, else the
 * stock at the From location; `null` while no From location is chosen. Legacy uses the entry
 * amount without the unit factor (decision `p5-10-transfer-max`).
 */
export function transferMax(
  entries: readonly StockEntryRow[],
  locationId: number | null,
  specificEntryId: string | null,
  factor: number,
  decimals: number,
): number | null {
  if (locationId === null) return null;
  const atLocation = entriesAt(entries, locationId);
  const entry = specificEntryId ? atLocation.find((e) => e.stock_id === specificEntryId) : null;
  const amount = entry
    ? Number(entry.amount)
    : atLocation.reduce((s, e) => s + Number(e.amount), 0);
  return Number((amount * factor).toFixed(decimals));
}

/** Legacy success toast (the spelling "Transfered" is legacy's). */
export function transferMessage(options: {
  amount: number;
  unit: UnitNames;
  productName: string;
  fromName: string;
  toName: string;
  formatOptions: FormatOptions;
}): string {
  const amount = Math.abs(options.amount);
  return __t(
    "Transfered %1$s of %2$s from %3$s to %4$s",
    `${formatQuantityAmount(amount, options.formatOptions)} ${unitName(amount, options.unit)}`,
    options.productName,
    options.fromName,
    options.toName,
  );
}

export interface FreezerHint {
  readonly tone: "info" | "warning";
  readonly text: string;
}

/** Toasts after a transfer into or out of a freezer. */
export function freezerHints(
  fromIsFreezer: boolean,
  toIsFreezer: boolean,
  shouldNotBeFrozen: boolean,
): FreezerHint[] {
  if (!fromIsFreezer && toIsFreezer) {
    const hints: FreezerHint[] = [{ tone: "info", text: __t("Frozen") }];
    if (shouldNotBeFrozen)
      hints.push({ tone: "warning", text: __t("This product shouldn't be frozen") });
    return hints;
  }
  if (fromIsFreezer && !toIsFreezer) return [{ tone: "info", text: __t("Thawed") }];
  return [];
}

export const TARE_WEIGHT_NOT_SUPPORTED =
  "Products with tare weight enabled are currently not supported for transfer";
export const NO_UNITS_AT_LOCATION = "There are no units available at this location";

// --- inventory --------------------------------------------------------------------------

export interface InventoryChange {
  /** `add`: stock will be purchased, `remove`: consumed, `null`: no change shown. */
  readonly kind: "add" | "remove" | null;
  /** The `#inventory-change-info` text, `null` when hidden. */
  readonly text: string | null;
}

/**
 * The difference preview under "New stock amount" ("This means 2 Packs will be added to stock").
 * `newAmount` is in the stock unit; with tare weight handling it includes the container.
 */
export function inventoryChange(options: {
  newAmount: number | null;
  stockAmount: number;
  tareWeight: number | null;
  unit: UnitNames;
  formatOptions: FormatOptions;
}): InventoryChange {
  const { newAmount, stockAmount, unit, formatOptions } = options;
  if (newAmount === null || !Number.isFinite(newAmount)) return { kind: null, text: null };
  const container = options.tareWeight ?? 0;
  const estimated = Math.abs(
    Number((newAmount - stockAmount - container).toFixed(formatOptions.decimalPlacesAmounts)),
  );
  const amount = `${formatQuantityAmount(estimated, formatOptions)} ${unitName(estimated, unit)}`;
  if (options.tareWeight !== null && newAmount < container) return { kind: null, text: null };
  if (newAmount > stockAmount + container) {
    return { kind: "add", text: __t("This means %s will be added to stock", amount) };
  }
  if (newAmount < stockAmount + container) {
    return { kind: "remove", text: __t("This means %s will be removed from stock", amount) };
  }
  return { kind: null, text: null };
}

/**
 * Due date prefill of a product (`default_best_before_days`): `null` = leave empty (0),
 * `2999-12-31` = never overdue (-1), else today + n days.
 */
export function defaultDueDate(defaultBestBeforeDays: number, today: Date): string | null {
  if (!defaultBestBeforeDays) return null;
  if (defaultBestBeforeDays === -1) return "2999-12-31";
  const date = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + defaultBestBeforeDays,
  );
  return formatDate(date);
}

/** The posted price: per stock unit (`price * factor`), fixed to the input decimals; `""` when empty. */
export function inventoryPostedPrice(
  price: number | null,
  factor: number,
  formatOptions: FormatOptions,
): string {
  if (!price) return "";
  return (price * factor).toFixed(formatOptions.decimalPlacesPricesInput);
}

/**
 * The price prefill in the selected unit: the last price (per stock unit) divided by the factor,
 * rounded to the display decimals; `null` without a last price.
 */
export function inventoryPricePrefill(
  lastPrice: number | null | undefined,
  factor: number,
  formatOptions: FormatOptions,
): number | null {
  if (!lastPrice) return null;
  return Number((lastPrice / factor).toFixed(formatOptions.decimalPlacesPricesDisplay));
}

/** The `#price-hint` ("means €1.00 per Piece") when a unit other than the stock unit is selected. */
export function inventoryPriceHint(options: {
  amount: number | null;
  price: number | null;
  factor: number;
  selectedUnitName: string | null;
  stockUnitName: string;
  formatOptions: FormatOptions;
}): string | null {
  const { amount, price, factor, selectedUnitName, stockUnitName, formatOptions } = options;
  if (!amount || !price || selectedUnitName === null || selectedUnitName === stockUnitName) {
    return null;
  }
  return __t(
    "means %1$s per %2$s",
    formatCurrency(
      Number((price * factor).toFixed(formatOptions.decimalPlacesPricesDisplay)),
      formatOptions,
    ),
    stockUnitName,
  );
}

/** Legacy success toast "Stock amount of Milk is now 3 Packs". */
export function inventoryMessage(options: {
  productName: string;
  stockAmount: number;
  unit: UnitNames;
  formatOptions: FormatOptions;
}): string {
  const { productName, stockAmount, unit, formatOptions } = options;
  return __t(
    "Stock amount of %1$s is now %2$s",
    productName,
    `${formatQuantityAmount(stockAmount, formatOptions)} ${unitName(stockAmount, unit)}`,
  );
}
