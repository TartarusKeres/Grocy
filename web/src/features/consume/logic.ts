// Owner WP: P5-09
/**
 * Pure logic of the consume page (port of `public/viewjs/consume.js`): location and stock entry
 * options, amount limits, the "Mark as opened" state, request bodies and toast texts.
 */
import { __t, selectPluralForm } from "@/i18n";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";

import type { ConsumeFormValues, StockEntryRow, StockLocationRow } from "./types";

export interface Option<V> {
  readonly value: V;
  readonly label: string;
}

export const NO_UNITS_MESSAGE = "There are no units available at this location";
export const SCAN_MODE_WARNING =
  "Scan mode is on but not all required fields could be populated automatically";

/**
 * Location select after a product was chosen: the product's stock locations (once each), the
 * default one marked "(Default location)". Selected: the default location when it has stock,
 * otherwise the first stock location (legacy `$("#location_id option")[1]`).
 */
export function locationOptions(
  stockLocations: readonly StockLocationRow[],
  defaultLocationId: number | null,
): { options: Option<number>[]; selected: number | null } {
  const options: Option<number>[] = [];
  const seen = new Set<number>();
  let amountAtDefault = 0;
  for (const row of stockLocations) {
    const id = Number(row.location_id);
    const isDefault = id === defaultLocationId;
    if (isDefault) amountAtDefault += Number(row.amount) || 0;
    if (seen.has(id)) continue;
    seen.add(id);
    options.push({
      value: id,
      label: isDefault ? `${row.location_name} (${__t("Default location")})` : row.location_name,
    });
  }
  const selected =
    amountAtDefault > 0 && defaultLocationId !== null
      ? defaultLocationId
      : (options[0]?.value ?? null);
  return { options, selected };
}

/** Legacy default location: the product's default consume location, else its location. */
export function defaultLocationOf(
  defaultConsumeLocationId: number | null | undefined,
  locationId: number | null | undefined,
): number | null {
  if (defaultConsumeLocationId) return Number(defaultConsumeLocationId);
  return locationId === null || locationId === undefined ? null : Number(locationId);
}

/** `YYYY-MM-DD` of a date column (legacy `moment(x).format("YYYY-MM-DD")`). */
function day(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

/** Option text of `#specific_stock_entry`. */
export function stockEntryLabel(entry: StockEntryRow): string {
  const openText = Number(entry.open) === 1 ? __t("Opened") : __t("Not opened");
  const note = entry.note ? ` ${entry.note}` : "";
  return (
    __t(
      "Amount: %1$s; Due on %2$s; Bought on %3$s",
      String(entry.amount),
      day(entry.best_before_date),
      day(entry.purchased_date),
    ) + `; ${openText}${note}`
  );
}

/** The stock entries at `locationId` as select options plus the legacy `sumValue`/`sumValueOpened`. */
export function entriesAtLocation(
  entries: readonly StockEntryRow[],
  locationId: number | null,
): { options: Option<string>[]; sum: number; sumOpened: number } {
  const options: Option<string>[] = [];
  let sum = 0;
  let sumOpened = 0;
  if (locationId === null) return { options, sum, sumOpened };
  for (const entry of entries) {
    if (Number(entry.location_id) !== locationId) continue;
    // Split entries share a stock_id; one option each (the select needs unique values).
    if (!options.some((o) => o.value === entry.stock_id)) {
      options.push({ value: entry.stock_id, label: stockEntryLabel(entry) });
    }
    const amount = Number(entry.amount) || 0;
    sum += amount;
    if (Number(entry.open) === 1) sumOpened += amount;
  }
  return { options, sum, sumOpened };
}

export interface LimitInput {
  /** `sumValue`: stock at the location, or the chosen stock entry's amount. */
  readonly available: number;
  /** Factor of the selected unit (1 stock unit = factor display units). */
  readonly factor: number;
  readonly tareWeightHandling: boolean;
  readonly tareWeight: number;
  readonly exactAmount: boolean;
  /** Parent product: sub-products may be substituted, so no maximum. */
  readonly hasChilds: boolean;
  readonly decimals: number;
}

/** Port of `RefreshForm`'s min/max of `#display_amount`; `min` undefined = the picker default. */
export function amountLimits(input: LimitInput): { min?: number; max: number | null } {
  const round = (n: number) => Number(n.toFixed(Math.max(input.decimals, 0)));
  if (input.tareWeightHandling && !input.exactAmount) {
    return {
      min: input.tareWeight,
      max: input.hasChilds ? null : round(input.available + input.tareWeight),
    };
  }
  return { max: input.hasChilds ? null : round(input.available * input.factor) };
}

/** Whether "Mark as opened" is enabled (legacy toggles the `disabled` class). */
export function canMarkOpened(input: {
  readonly amount: number | null;
  readonly sum: number;
  readonly sumOpened: number;
  readonly tareWeightHandling: boolean;
  readonly disableOpen: boolean;
}): boolean {
  if (input.tareWeightHandling || input.disableOpen) return false;
  if (input.sum === input.sumOpened) return false;
  return input.amount === null || input.amount <= input.sum - input.sumOpened;
}

export interface BodyFlags {
  readonly locationTracking: boolean;
  readonly recipes: boolean;
}

/** Body of `POST stock/products/{id}/consume`. */
export function consumeBody(values: ConsumeFormValues, flags: BodyFlags) {
  return {
    amount: values.amount ?? 0,
    exact_amount: values.consume_exact_amount,
    spoiled: values.spoiled,
    allow_subproduct_substitution: true,
    ...(values.use_specific_stock_entry && values.specific_stock_entry
      ? { stock_entry_id: values.specific_stock_entry }
      : {}),
    ...(flags.locationTracking && values.location_id !== null
      ? { location_id: values.location_id }
      : {}),
    ...(flags.recipes && values.recipe_id !== null ? { recipe_id: values.recipe_id } : {}),
  };
}

/** Body of `POST stock/products/{id}/open`. */
export function openBody(values: ConsumeFormValues) {
  return {
    amount: values.amount ?? 0,
    allow_subproduct_substitution: true,
    ...(values.location_id !== null ? { location_id: values.location_id } : {}),
    ...(values.use_specific_stock_entry && values.specific_stock_entry
      ? { stock_entry_id: values.specific_stock_entry }
      : {}),
  };
}

export interface ToastProduct {
  readonly name: string;
  readonly quName: string;
  readonly quNamePlural: string | null;
  readonly tareWeightHandling: boolean;
  readonly tareWeight: number;
  /** Stock amount before the booking. */
  readonly stockAmount: number;
}

function amountWithUnit(amount: number, product: ToastProduct, opts: FormatOptions): string {
  const unit = selectPluralForm(amount, product.quName, product.quNamePlural ?? "");
  return `${formatQuantityAmount(amount, opts)} ${unit}`;
}

/** "Removed %1$s of %2$s from stock"; tare weight: the difference to the weighed container. */
export function removedMessage(
  amount: number,
  exactAmount: boolean,
  product: ToastProduct,
  opts: FormatOptions,
): string {
  const removed =
    product.tareWeightHandling && !exactAmount
      ? Math.abs(amount - (product.tareWeight + product.stockAmount))
      : Math.abs(amount);
  return __t(
    "Removed %1$s of %2$s from stock",
    amountWithUnit(removed, product, opts),
    product.name,
  );
}

/** "Marked %1$s of %2$s as opened". */
export function openedMessage(amount: number, product: ToastProduct, opts: FormatOptions): string {
  return __t("Marked %1$s of %2$s as opened", amountWithUnit(amount, product, opts), product.name);
}
