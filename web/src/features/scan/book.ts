// Owner WP: ADD-001
"use client";

/**
 * Data fetching and bookings of the quick scan page. Every booking goes through the same API
 * route, with the same body, as the equivalent booking on `/purchase`, `/consume`, `/transfer`
 * or `/inventory` (their api/logic helpers), so the stock_log rows are identical.
 */
import { api } from "@/client/api";
import type { QuOption } from "@/components/grocy/product-amount-picker";
import { fetchProductDetails, type ProductSelection } from "@/components/grocy/product-picker";
import { consumeProduct, openProduct } from "@/features/consume/api";
import { consumeBody, openBody, openedMessage, removedMessage } from "@/features/consume/logic";
import {
  addProductToStock,
  fetchBarcodeDefaults,
  updateBarcodeLastPrice,
} from "@/features/purchase/api";
import { postedUnitPrice, successMessage } from "@/features/purchase/logic";
import {
  inventoryProduct,
  transferProduct,
  type InventoryPost,
} from "@/features/transfer-inventory/api";
import {
  inventoryMessage,
  inventoryPostedPrice,
  transferMessage,
} from "@/features/transfer-inventory/logic";
import { formatQuantityAmount, type FormatOptions } from "@/lib/format";
import { selectPluralForm } from "@/i18n";

import type { ScanMode } from "./logic";
import {
  isTare,
  productOf,
  stockAmountOf,
  type PanelSource,
  type PanelValues,
  type ScanStockEntry,
  type ScanStockLocation,
} from "./panel";
import type { ScanFlags, ScanLocation } from "./types";

/** Fetches what the panel needs for a scan in `mode`. */
export async function fetchPanelSource(
  selection: ProductSelection,
  mode: ScanMode,
): Promise<PanelSource> {
  const productId = selection.product_id;
  const [details, barcode, stockLocations, entries] = await Promise.all([
    fetchProductDetails(productId),
    selection.barcode !== null && !selection.grocycode
      ? fetchBarcodeDefaults(selection.barcode).catch(() => null)
      : Promise.resolve(null),
    api
      .GET("/stock/products/{productId}/locations", {
        params: {
          path: { productId },
          // Consume offers sub-product stock (as /consume does); Transfer does not.
          query: { include_sub_products: mode === "consume" },
        },
      })
      .then(({ data }) => (data ?? []) as unknown as ScanStockLocation[]),
    selection.stock_entry_id
      ? api
          .GET("/stock/products/{productId}/entries", {
            params: { path: { productId }, query: { include_sub_products: true } },
          })
          .then(({ data }) => (data ?? []) as unknown as ScanStockEntry[])
      : Promise.resolve([] as ScanStockEntry[]),
  ]);
  const stockEntry = selection.stock_entry_id
    ? (entries.find((e) => e.stock_id === selection.stock_entry_id) ?? null)
    : null;
  return { selection, details, barcode, stockLocations, stockEntry };
}

export interface BookingContext {
  readonly mode: ScanMode | "open";
  readonly source: PanelSource;
  readonly values: PanelValues;
  readonly options: readonly QuOption[];
  readonly flags: ScanFlags;
  readonly locations: readonly ScanLocation[];
  readonly formatOptions: FormatOptions;
}

export interface BookingResult {
  readonly transactionId: string;
  /** The legacy success text of the equivalent page. */
  readonly message: string;
  /** "2 Packs" for the log. */
  readonly amountText: string;
  readonly location: string | null;
}

function amountText(amount: number, unit: QuOption | undefined, opts: FormatOptions): string {
  if (!unit) return formatQuantityAmount(amount, opts);
  return `${formatQuantityAmount(amount, opts)} ${selectPluralForm(amount, unit.name, unit.namePlural)}`;
}

/** Books the panel; throws the API error (its message is the server's). */
export async function bookPanel(ctx: BookingContext): Promise<BookingResult> {
  const { source, values, options, flags, formatOptions: opts } = ctx;
  const { details } = source;
  const productId = source.selection.product_id;
  const p = productOf(details);
  const tare = isTare(details);
  const unit = options.find((o) => o.id === values.qu_id);
  const factor = unit?.factor ?? 1;
  const stockAmount = stockAmountOf(values, options, opts.decimalPlacesAmounts) ?? 0;
  const locationName = (id: number | null) => ctx.locations.find((l) => l.id === id)?.name ?? null;
  const stockUnit = {
    name: String(details.quantity_unit_stock?.name ?? ""),
    name_plural: details.quantity_unit_stock?.name_plural ?? null,
  };
  const toastProduct = {
    name: String(p.name ?? ""),
    quName: stockUnit.name,
    quNamePlural: stockUnit.name_plural,
    tareWeightHandling: tare,
    tareWeight: Number(p.tare_weight ?? 0),
    stockAmount: Number(details.stock_amount ?? 0),
  };
  const entryId = source.stockEntry?.stock_id ?? null;
  const consumeValues = {
    product_id: productId,
    display_amount: values.amount,
    qu_id: values.qu_id,
    amount: stockAmount,
    location_id: flags.locationTracking ? values.location_id : null,
    consume_exact_amount: false,
    spoiled: values.spoiled,
    use_specific_stock_entry: entryId !== null,
    specific_stock_entry: entryId,
    recipe_id: null,
  };

  switch (ctx.mode) {
    case "purchase": {
      const transactionId = await addProductToStock(productId, {
        amount: stockAmount,
        note: values.note,
        price: flags.priceTracking
          ? postedUnitPrice({
              price: values.price,
              priceType: values.price_type,
              factor,
              displayAmount: values.amount,
              tareWeight: tare ? Number(p.tare_weight ?? 0) : null,
              decimals: opts.decimalPlacesPricesInput,
            })
          : 0,
        best_before_date: flags.bestBeforeTracking ? values.best_before_date : null,
        ...(flags.priceTracking ? { shopping_location_id: values.shopping_location_id } : {}),
        ...(flags.locationTracking ? { location_id: values.location_id } : {}),
      });
      if (source.barcode !== null && !source.selection.grocycode) {
        void updateBarcodeLastPrice(source.barcode.id, values.price);
      }
      return {
        transactionId,
        message: successMessage({
          amount: stockAmount,
          productName: String(p.name ?? ""),
          stockUnit,
          tare: tare
            ? {
                stockAmount: Number(details.stock_amount ?? 0),
                tareWeight: Number(p.tare_weight ?? 0),
              }
            : null,
          formatOptions: opts,
        }),
        amountText: amountText(values.amount ?? 0, unit, opts),
        location: flags.locationTracking ? locationName(values.location_id) : null,
      };
    }
    case "consume": {
      const transactionId = await consumeProduct(
        productId,
        consumeBody(consumeValues, { locationTracking: flags.locationTracking, recipes: false }),
      );
      return {
        transactionId,
        message: removedMessage(stockAmount, false, toastProduct, opts),
        amountText: amountText(values.amount ?? 0, unit, opts),
        location: flags.locationTracking ? locationName(values.location_id) : null,
      };
    }
    case "open": {
      const transactionId = await openProduct(productId, openBody(consumeValues));
      return {
        transactionId,
        message: openedMessage(stockAmount, toastProduct, opts),
        amountText: amountText(values.amount ?? 0, unit, opts),
        location: flags.locationTracking ? locationName(values.location_id) : null,
      };
    }
    case "transfer": {
      const from = values.location_id as number;
      const to = values.location_id_to as number;
      const transactionId = await transferProduct(productId, {
        amount: stockAmount,
        location_id_from: from,
        location_id_to: to,
        ...(entryId !== null ? { stock_entry_id: entryId } : {}),
      });
      return {
        transactionId,
        message: transferMessage({
          amount: stockAmount,
          unit: stockUnit,
          productName: String(p.name ?? ""),
          fromName: locationName(from) ?? "",
          toName: locationName(to) ?? "",
          formatOptions: opts,
        }),
        amountText: amountText(values.amount ?? 0, unit, opts),
        location: `${locationName(from) ?? ""} → ${locationName(to) ?? ""}`,
      };
    }
    case "inventory": {
      const body: InventoryPost = {
        new_amount: values.new_amount ?? 0,
        best_before_date: values.best_before_date,
        note: values.note,
        price: flags.priceTracking ? inventoryPostedPrice(values.price, 1, opts) : 0,
      };
      if (flags.priceTracking) body.shopping_location_id = values.shopping_location_id;
      if (flags.locationTracking) body.location_id = values.location_id;
      const transactionId = await inventoryProduct(productId, body);
      const after = await fetchProductDetails(productId);
      const stockUnitOption: QuOption = {
        id: 0,
        name: stockUnit.name,
        namePlural: stockUnit.name_plural || stockUnit.name,
        factor: 1,
      };
      return {
        transactionId,
        message: inventoryMessage({
          productName: String(after.product?.name ?? p.name ?? ""),
          stockAmount: Number(after.stock_amount ?? 0),
          unit: stockUnit,
          formatOptions: opts,
        }),
        amountText: amountText(values.new_amount ?? 0, stockUnitOption, opts),
        location: flags.locationTracking ? locationName(values.location_id) : null,
      };
    }
  }
}
