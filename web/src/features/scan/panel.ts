// Owner WP: ADD-001
/**
 * The action panel's prefill per mode: the same defaults as `/purchase`, `/consume`,
 * `/transfer` and `/inventory` (their logic helpers), computed from data fetched once per scan.
 */
import {
  buildQuOptions,
  toDestinationAmount,
  toDisplayAmount,
  type QuOption,
  type ResolvedConversion,
} from "@/components/grocy/product-amount-picker";
import type { ProductDetails, ProductSelection } from "@/components/grocy/product-picker";
import { defaultLocationOf, locationOptions } from "@/features/consume/logic";
import type { BarcodeDefaults } from "@/features/purchase/api";
import {
  defaultPriceType,
  prefillDueDate,
  prefillPrice,
  type PriceType,
} from "@/features/purchase/logic";
import {
  defaultDueDate,
  fromLocationOptions,
  inventoryPricePrefill,
} from "@/features/transfer-inventory/logic";
import type { FormatOptions } from "@/lib/format";

import { autoBookBlocker, type Blocker, type ScanMode } from "./logic";
import type { ScanDefaults, ScanFlags, ScanLocation } from "./types";

/** A row of `GET stock/products/{id}/locations` (with amount and freezer flag). */
export interface ScanStockLocation {
  readonly location_id: number;
  readonly location_name: string;
  readonly location_is_freezer?: number;
  readonly amount: number;
}

/** The columns of a `GET stock/products/{id}/entries` row the panel needs. */
export interface ScanStockEntry {
  readonly stock_id: string;
  readonly amount: number;
  readonly location_id: number | null;
}

export interface PanelValues {
  /** Amount in the selected unit (Purchase, Consume, Transfer). */
  amount: number | null;
  qu_id: number | null;
  best_before_date: string;
  price: number | null;
  price_type: PriceType;
  shopping_location_id: number | null;
  /** Purchase/Inventory: location; Consume: from; Transfer: From. */
  location_id: number | null;
  location_id_to: number | null;
  spoiled: boolean;
  /** Inventory: new total in the stock unit. */
  new_amount: number | null;
  note: string;
}

/** Everything known about the scanned product, fetched once per scan. */
export interface PanelSource {
  readonly selection: ProductSelection;
  readonly details: ProductDetails;
  readonly barcode: BarcodeDefaults | null;
  /** Stock per location (Consume: with sub-products). */
  readonly stockLocations: readonly ScanStockLocation[];
  /** The stock entry of a `grcy:p:<id>:<stock_id>` code, when found. */
  readonly stockEntry: ScanStockEntry | null;
}

export interface PrefillContext {
  readonly mode: ScanMode;
  readonly flags: ScanFlags;
  readonly defaults: ScanDefaults;
  readonly conversions: readonly ResolvedConversion[];
  readonly locations: readonly ScanLocation[];
  readonly formatOptions: FormatOptions;
  readonly today: Date;
  /** Amount of the `n*` prefix. */
  readonly prefixAmount: number | null;
  /** Transfer: the last To location of this session. */
  readonly stickyTo: number | null;
}

type DetailsProduct = NonNullable<ProductDetails["product"]> & {
  default_purchase_price_type?: number | null;
  default_best_before_days_after_freezing?: number | null;
  default_consume_location_id?: number | null;
  quick_consume_amount?: number | null;
};

export function productOf(details: ProductDetails): DetailsProduct {
  return (details.product ?? {}) as DetailsProduct;
}

const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);

export function isTare(details: ProductDetails): boolean {
  return Number(productOf(details).enable_tare_weight_handling ?? 0) === 1;
}

export function stockQuIdOf(details: ProductDetails): number | null {
  return numOrNull(details.quantity_unit_stock?.id);
}

/** Unit options of the product (the stock unit first when no conversion lists it). */
export function unitOptions(
  conversions: readonly ResolvedConversion[],
  details: ProductDetails,
): QuOption[] {
  const stockQuId = stockQuIdOf(details);
  const productId = Number(productOf(details).id);
  if (stockQuId === null) return [];
  const options = buildQuOptions(conversions, productId, stockQuId);
  if (!options.some((o) => o.id === stockQuId)) {
    const unit = details.quantity_unit_stock;
    options.unshift({
      id: stockQuId,
      name: String(unit?.name ?? ""),
      namePlural: String(unit?.name_plural || unit?.name || ""),
      factor: 1,
    });
  }
  return options;
}

/** Amount in stock at a location (sum of its rows), null when the location is unknown. */
export function availableAt(
  rows: readonly ScanStockLocation[],
  locationId: number | null,
  entry: ScanStockEntry | null,
): number {
  if (entry) return Number(entry.amount) || 0;
  return rows
    .filter((r) => Number(r.location_id) === locationId)
    .reduce((s, r) => s + (Number(r.amount) || 0), 0);
}

/** The panel's prefilled values for a scan in `ctx.mode`. */
export function prefillPanel(source: PanelSource, ctx: PrefillContext): PanelValues {
  const { details, barcode, selection } = source;
  const { flags, defaults, formatOptions } = ctx;
  const p = productOf(details);
  const tare = isTare(details);
  const stockQuId = stockQuIdOf(details);
  const options = unitOptions(ctx.conversions, details);
  const factor = (id: number | null) => options.find((o) => o.id === id)?.factor ?? 1;
  const location = numOrNull(details.location?.id);
  const usesBarcode = barcode !== null && !selection.grocycode;

  const values: PanelValues = {
    amount: null,
    qu_id: stockQuId,
    best_before_date: "",
    price: null,
    price_type: "unit-price",
    shopping_location_id: null,
    location_id: null,
    location_id_to: null,
    spoiled: false,
    new_amount: null,
    note: "",
  };

  switch (ctx.mode) {
    case "purchase": {
      values.qu_id = tare
        ? stockQuId
        : (numOrNull(details.default_quantity_unit_purchase?.id) ?? stockQuId);
      values.amount = defaults.purchaseAmount;
      if (flags.priceTracking) {
        const extra = details as { default_shopping_location_id?: number | null };
        values.shopping_location_id =
          numOrNull(details.last_shopping_location_id) ??
          numOrNull(extra.default_shopping_location_id);
        values.price = prefillPrice(
          details.last_price,
          factor(values.qu_id),
          formatOptions.decimalPlacesPricesDisplay,
        );
      }
      if (flags.locationTracking) values.location_id = location;
      if (flags.bestBeforeTracking) {
        const isFreezer = ctx.locations.find((l) => l.id === location)?.is_freezer === 1;
        values.best_before_date =
          prefillDueDate({
            product: p,
            isFreezer,
            freezing: flags.freezing,
            current: "",
            today: ctx.today,
          }) ?? "";
      }
      values.price_type = defaultPriceType(p.default_purchase_price_type) ?? "unit-price";
      if (usesBarcode) {
        if (barcode.amount) values.amount = barcode.amount;
        if (barcode.qu_id) values.qu_id = barcode.qu_id;
        if (flags.priceTracking && barcode.shopping_location_id !== null) {
          values.shopping_location_id = barcode.shopping_location_id;
        }
        if (barcode.last_price) {
          values.price = barcode.last_price;
          values.price_type = "total-price";
        }
        if (barcode.note) values.note = barcode.note;
      }
      break;
    }
    case "consume": {
      const consumeQuId = numOrNull(details.default_quantity_unit_consume?.id) ?? stockQuId;
      values.qu_id = consumeQuId;
      values.amount = defaults.useQuickConsumeAmount
        ? toDisplayAmount(
            Number(p.quick_consume_amount) || 0,
            factor(consumeQuId),
            formatOptions.decimalPlacesAmounts,
          )
        : defaults.consumeAmount;
      values.location_id = locationOptions(
        source.stockLocations.map((r) => ({ ...r, amount: Number(r.amount) })),
        defaultLocationOf(numOrNull(p.default_consume_location_id), location),
      ).selected;
      if (source.stockEntry) {
        values.location_id = numOrNull(source.stockEntry.location_id);
        values.amount = Number(source.stockEntry.amount);
      }
      if (usesBarcode) {
        if (barcode.amount !== null) values.amount = barcode.amount;
        if (barcode.qu_id !== null) values.qu_id = barcode.qu_id;
      }
      break;
    }
    case "transfer": {
      values.amount = defaults.transferAmount;
      values.location_id = fromLocationOptions(
        source.stockLocations.map((r) => ({
          location_id: r.location_id,
          location_name: r.location_name,
          location_is_freezer: Number(r.location_is_freezer ?? 0),
        })),
        location,
      ).selected;
      if (source.stockEntry) {
        values.location_id = numOrNull(source.stockEntry.location_id);
      }
      values.location_id_to =
        ctx.stickyTo !== null && ctx.stickyTo !== values.location_id ? ctx.stickyTo : null;
      if (usesBarcode) {
        if (barcode.amount) values.amount = barcode.amount;
        if (barcode.qu_id) values.qu_id = barcode.qu_id;
      }
      break;
    }
    case "inventory": {
      values.new_amount = Number(details.stock_amount ?? 0);
      values.price = inventoryPricePrefill(details.last_price, 1, formatOptions);
      if (flags.priceTracking) {
        values.shopping_location_id = numOrNull(details.last_shopping_location_id) || null;
      }
      if (flags.locationTracking) values.location_id = location || null;
      if (flags.bestBeforeTracking) {
        values.best_before_date =
          defaultDueDate(Number(p.default_best_before_days ?? 0), ctx.today) ?? "";
      }
      break;
    }
  }
  if (ctx.prefixAmount !== null) {
    if (ctx.mode === "inventory") values.new_amount = ctx.prefixAmount;
    else values.amount = ctx.prefixAmount;
  }
  return values;
}

/** The panel amount in the stock unit (`null` without a valid amount or unit). */
export function stockAmountOf(
  values: PanelValues,
  options: readonly QuOption[],
  decimals: number,
): number | null {
  const factor = options.find((o) => o.id === values.qu_id)?.factor ?? null;
  return toDestinationAmount(values.amount, factor, decimals);
}

/** What keeps the panel from booking without the user (see `autoBookBlocker`). */
export function panelBlocker(
  mode: ScanMode,
  source: PanelSource,
  values: PanelValues,
  options: readonly QuOption[],
  flags: ScanFlags,
  decimals: number,
  { ignoreTare = false }: { readonly ignoreTare?: boolean } = {},
): Blocker | null {
  const stockAmount = stockAmountOf(values, options, decimals);
  return autoBookBlocker({
    mode,
    amount: values.amount,
    stockAmount,
    tareWeightHandling: !ignoreTare && isTare(source.details),
    bestBeforeTracking: flags.bestBeforeTracking,
    bestBeforeDate: values.best_before_date,
    locationTracking: flags.locationTracking,
    locationId: values.location_id,
    toLocationId: values.location_id_to,
    available:
      mode === "consume" || mode === "transfer"
        ? flags.locationTracking || source.stockEntry
          ? availableAt(source.stockLocations, values.location_id, source.stockEntry)
          : source.stockLocations.reduce((s, r) => s + (Number(r.amount) || 0), 0)
        : null,
    hasChilds: mode === "consume" && source.details.has_childs === true,
  });
}

/**
 * What keeps a booking the user asked for (Enter / Book) from being sent: the auto-book rules
 * without the "tare weight needs a person" and "Inventory needs a count" parts; Inventory needs a
 * new amount and, when it adds stock, a due date (as on `/inventory`).
 */
export function manualBlocker(
  mode: ScanMode,
  source: PanelSource,
  values: PanelValues,
  options: readonly QuOption[],
  flags: ScanFlags,
  decimals: number,
): Blocker | null {
  if (mode === "inventory") {
    if (
      values.new_amount === null ||
      !Number.isFinite(values.new_amount) ||
      values.new_amount < 0
    ) {
      return { field: "new_amount", message: "An amount is required" };
    }
    const adding = values.new_amount > Number(source.details.stock_amount ?? 0);
    if (flags.bestBeforeTracking && adding && !values.best_before_date) {
      return { field: "best_before_date", message: "A due date is required" };
    }
    return null;
  }
  return panelBlocker(mode, source, values, options, flags, decimals, { ignoreTare: true });
}
