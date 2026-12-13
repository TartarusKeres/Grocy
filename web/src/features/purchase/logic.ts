// Owner WP: P5-08
/**
 * Pure logic of the purchase page (port of `public/viewjs/purchase.js`): price conversion between
 * the entered price and the posted unit price, the "means … per …" hint, the due date prefill and
 * the success message.
 */
import { addDays } from "date-fns";

import { formatValue } from "@/components/grocy/date-picker";
import { __n, __t } from "@/i18n";
import { formatCurrency, formatQuantityAmount, type FormatOptions } from "@/lib/format";

/** Legacy shortcut value of the due date picker ("Never overdue"). */
export const NEVER_OVERDUE = "2999-12-31";

export type PriceType = "unit-price" | "total-price";

/** `products.default_purchase_price_type`: 1 unspecified (keep), 2 unit price, 3 total price. */
export function defaultPriceType(value: number | null | undefined): PriceType | null {
  if (Number(value) === 2) return "unit-price";
  if (Number(value) === 3) return "total-price";
  return null;
}

/** JS `Number.prototype.toFixed` kept as a number (legacy posts the `toFixed` string). */
function fixed(value: number, decimals: number): number {
  return Number(value.toFixed(Math.max(0, Math.trunc(decimals))));
}

export interface PostedPriceInput {
  /** The entered price (`#price`), `null` when empty. */
  readonly price: number | null;
  readonly priceType: PriceType;
  /** Factor of the selected unit: 1 stock unit = `factor` of it. */
  readonly factor: number;
  /** The entered amount (`#display_amount`). */
  readonly displayAmount: number | null;
  /** Tare weight, when the product has tare weight handling. */
  readonly tareWeight: number | null;
  /** User setting `stock_decimal_places_prices_input`. */
  readonly decimals: number;
}

/**
 * The `price` posted to `stock/products/<id>/add` (per stock unit). Port of the submit handler:
 * `(price * factor).toFixed(d)`, divided by the amount (minus the tare weight) for a total price.
 * An empty price posts 0 (legacy `"" * factor`).
 */
export function postedUnitPrice({
  price,
  priceType,
  factor,
  displayAmount,
  tareWeight,
  decimals,
}: PostedPriceInput): number {
  const perUnit = fixed((price ?? 0) * factor, decimals);
  if (priceType !== "total-price") return perUnit;
  const amount = (displayAmount ?? 0) - (tareWeight ?? 0);
  const total = perUnit / amount;
  return Number.isFinite(total) ? fixed(total, decimals) : 0;
}

/**
 * The price prefilled after choosing a product: the last price per stock unit shown per selected
 * unit (`last_price / factor`, display decimals); `null` (empty) without a last price or with 0.
 */
export function prefillPrice(
  lastPrice: number | null | undefined,
  factor: number,
  decimals: number,
): number | null {
  if (lastPrice === null || lastPrice === undefined || Number(lastPrice) === 0) return null;
  return fixed(Number(lastPrice) / factor, decimals);
}

export interface PriceHintInput extends Omit<PostedPriceInput, "decimals"> {
  /** The amount in stock units (`#amount`). */
  readonly amount: number | null;
  /** The selected unit is the stock unit. */
  readonly isStockUnit: boolean;
  readonly stockUnitName: string;
  readonly formatOptions: FormatOptions;
}

/**
 * Port of `RefreshPriceHint`: "means 1.50 € per Piece" for a total price or a price in another
 * unit than the stock unit; `null` otherwise or without amount/price.
 */
export function priceHint({
  price,
  priceType,
  factor,
  displayAmount,
  tareWeight,
  amount,
  isStockUnit,
  stockUnitName,
  formatOptions,
}: PriceHintInput): string | null {
  if (!amount || !price) return null;
  if (priceType !== "total-price" && isStockUnit) return null;
  const decimals = formatOptions.decimalPlacesPricesDisplay;
  let value = fixed(price * factor, decimals);
  if (priceType === "total-price") {
    value = fixed(value / ((displayAmount ?? 0) - (tareWeight ?? 0)), decimals);
  }
  return __t("means %1$s per %2$s", formatCurrency(value, formatOptions), stockUnitName);
}

/** The radio label of the unit price: "Pack price" once a unit is selected, else "Unit price". */
export function unitPriceLabel(unitName: string | null | undefined): string {
  return unitName ? `${unitName} ${__t("price")}` : __t("Unit price");
}

export interface DueDateProduct {
  readonly default_best_before_days?: number | null;
  readonly default_best_before_days_after_freezing?: number | null;
}

export interface DueDatePrefillInput {
  readonly product: DueDateProduct;
  /** The chosen location's `is_freezer`, `null` without a location. */
  readonly isFreezer: boolean;
  /** FEATURE_FLAG_STOCK_PRODUCT_FREEZING. */
  readonly freezing: boolean;
  /** The current due date (`""` when empty). */
  readonly current: string;
  readonly today: Date;
}

function dueIn(days: number, today: Date): string {
  return days === -1 ? NEVER_OVERDUE : formatValue(addDays(today, days), "YYYY-MM-DD");
}

/**
 * Port of `PrefillBestBeforeDate`: the default due date when none is set; in a freezer the due
 * date after freezing, when none is set or the current one is the product default. Returns the
 * new value, or `null` to keep the current one.
 */
export function prefillDueDate({
  product,
  isFreezer,
  freezing,
  current,
  today,
}: DueDatePrefillInput): string | null {
  const days = Number(product.default_best_before_days ?? 0);
  const freezerDays = Number(product.default_best_before_days_after_freezing ?? 0);
  const dueDefault = days !== 0 ? dueIn(days, today) : null;
  const dueFreezer = freezing && isFreezer && freezerDays !== 0 ? dueIn(freezerDays, today) : null;

  let next: string | null = null;
  if (dueDefault && !current) next = dueDefault;
  if (dueFreezer && (!current || current === dueDefault)) next = dueFreezer;
  return next;
}

/** "This is due earlier than already in stock items" (setting `show_warning_on_purchase_when_due_date_is_earlier_than_next`). */
export function isDueEarlierThanNext(
  dueDate: string | null | undefined,
  nextDueDate: string | null | undefined,
): boolean {
  if (!dueDate || !nextDueDate) return false;
  return dueDate.slice(0, 10) < nextDueDate.slice(0, 10);
}

export interface SuccessMessageInput {
  /** The posted amount (stock unit; for tare weight products the gross weight). */
  readonly amount: number;
  readonly productName: string;
  readonly stockUnit: { readonly name: string; readonly name_plural?: string | null };
  /** Tare weight handling: the message shows `amount - stock - tare`, like legacy. */
  readonly tare: { readonly stockAmount: number; readonly tareWeight: number } | null;
  readonly formatOptions: FormatOptions;
}

/** "Added 2 Packs of Milk to stock". */
export function successMessage({
  amount,
  productName,
  stockUnit,
  tare,
  formatOptions,
}: SuccessMessageInput): string {
  const shown = tare ? amount - tare.stockAmount - tare.tareWeight : amount;
  const text = tare ? String(shown) : formatQuantityAmount(shown, formatOptions);
  const unit = __n(shown, stockUnit.name, stockUnit.name_plural || stockUnit.name, true);
  return __t("Added %1$s of %2$s to stock", `${text} ${unit}`, productName);
}

export const SCAN_MODE_HINT =
  "When enabled, after changing/scanning a product and if all fields could be automatically populated (by product and/or barcode defaults), the transaction is automatically submitted";
export const SCAN_MODE_INCOMPLETE =
  "Scan mode is on but not all required fields could be populated automatically";
export const DUE_EARLIER_WARNING = "This is due earlier than already in stock items";
export const SHOPPING_LIST_FLOW = "shoppinglistitemtostock";

/** Legacy `BoolVal` of a user setting. */
export function settingBool(value: unknown): boolean {
  if (typeof value === "string") return ["1", "true", "on", "yes"].includes(value.toLowerCase());
  return value === true || value === 1;
}

/** A user setting as a number (`fallback` when empty or not numeric). */
export function settingNumber(value: unknown, fallback: number): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}
