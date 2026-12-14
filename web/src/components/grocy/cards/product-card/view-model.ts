// Owner WP: P4-07
/**
 * Pure part of the product card: turns the `/stock/products/{id}` and `.../price-history` payloads
 * into display strings. Port of `Grocy.Components.ProductCard.Refresh`
 * (`public/viewjs/components/productcard.js`).
 */
import { fileUrl } from "@/lib/files";
import type { LinePoint, LineSeries } from "@/components/grocy/charts";
import {
  formatCurrency,
  formatQuantityAmount,
  formatTimeago,
  humanizeDuration,
  NEVER_DATE,
  toNumberOrNull,
  type FormatOptions,
  type Timeago,
} from "@/lib/format";
import { selectPluralForm } from "@/i18n";

interface NamedRow {
  readonly id?: number;
  readonly name?: string | null;
  readonly name_plural?: string | null;
}

/** The fields of the `/stock/products/{id}` answer the card reads (legacy `ProductDetails`). */
export interface ProductDetails {
  readonly product: NamedRow & {
    readonly id: number;
    readonly description?: string | null;
    readonly no_own_stock?: number | string | null;
    readonly picture_file_name?: string | null;
  };
  readonly quantity_unit_stock?: NamedRow | null;
  readonly quantity_unit_price?: NamedRow | null;
  readonly location?: NamedRow | null;
  readonly last_purchased?: string | null;
  readonly last_used?: string | null;
  readonly stock_amount?: number | string | null;
  readonly stock_value?: number | string | null;
  readonly stock_amount_opened?: number | string | null;
  readonly stock_amount_aggregated?: number | string | null;
  readonly stock_amount_opened_aggregated?: number | string | null;
  readonly is_aggregated_amount?: number | string | null;
  readonly last_price?: number | string | null;
  readonly avg_price?: number | string | null;
  readonly average_shelf_life_days?: number | string | null;
  readonly spoil_rate_percent?: number | string | null;
  readonly qu_conversion_factor_price_to_stock?: number | string | null;
}

/** One `/stock/products/{id}/price-history` row. */
export interface PriceHistoryPoint {
  readonly date: string;
  readonly price: number | string;
  readonly shopping_location?: NamedRow | null;
}

export interface PriceText {
  /** Per price unit, e.g. "$1.20 per Pack". */
  readonly text: string;
  /** Tooltip: per stock unit, e.g. "$0.20 per Piece". */
  readonly tooltip: string | null;
}

export interface ProductCardView {
  readonly productId: number;
  readonly name: string;
  readonly description: string;
  /** `no_own_stock`: only the aggregated amount is shown. */
  readonly ownStockHidden: boolean;
  readonly stockAmount: string;
  readonly stockUnit: string;
  /** "2 opened", or "" when nothing is open. */
  readonly stockOpened: string;
  readonly aggregated: { amount: string; unit: string; opened: string } | null;
  readonly stockValue: string;
  readonly location: string;
  readonly lastPurchased: Timeago;
  readonly lastUsed: Timeago;
  readonly lastPrice: PriceText;
  readonly averagePrice: PriceText;
  readonly averageShelfLife: string;
  readonly spoilRate: string;
  /** Downscaled picture URL (legacy `best_fit_width=400`), or `null` without a picture. */
  readonly pictureUrl: string | null;
}

const num = (v: number | string | null | undefined): number => toNumberOrNull(v) ?? 0;

function unitName(unit: NamedRow | null | undefined, count: number): string {
  return selectPluralForm(count, unit?.name ?? "", unit?.name_plural ?? "");
}

function openedText(amount: number, opts: FormatOptions): string {
  return amount > 0 ? `${formatQuantityAmount(amount, opts)} opened` : "";
}

function priceText(
  price: number | string | null | undefined,
  factor: number,
  details: ProductDetails,
  opts: FormatOptions,
): PriceText {
  const p = toNumberOrNull(price);
  if (p === null) {
    return { text: "Unknown", tooltip: null };
  }
  return {
    text: `${formatCurrency(p * factor, opts)} per ${details.quantity_unit_price?.name ?? ""}`,
    tooltip: `${formatCurrency(p, opts)} per ${details.quantity_unit_stock?.name ?? ""}`,
  };
}

/** Legacy: -1 = "Unknown", > 73000 days (200 years) = "Unlimited", else moment `humanize()`. */
export function averageShelfLifeText(days: number | string | null | undefined): string {
  const d = num(days);
  if (d === -1) return "Unknown";
  if (d > 73000) return "Unlimited";
  return humanizeDuration(d * 864e5);
}

/** Legacy `(spoil_rate_percent / 100).toLocaleString(undefined, { style: "percent" })`. */
export function spoilRateText(percent: number | string | null | undefined): string {
  return (num(percent) / 100).toLocaleString("en", { style: "percent" });
}

export function buildProductCardView(
  details: ProductDetails,
  opts: FormatOptions,
  now: Date,
): ProductCardView {
  const amount = num(details.stock_amount);
  const factor = toNumberOrNull(details.qu_conversion_factor_price_to_stock) ?? 1;
  const aggregatedAmount = num(details.stock_amount_aggregated);
  return {
    productId: details.product.id,
    name: details.product.name ?? "",
    description: details.product.description ?? "",
    ownStockHidden: num(details.product.no_own_stock) === 1,
    stockAmount: formatQuantityAmount(amount, opts),
    stockUnit: unitName(details.quantity_unit_stock, amount),
    stockOpened: openedText(num(details.stock_amount_opened), opts),
    aggregated:
      num(details.is_aggregated_amount) === 1
        ? {
            amount: formatQuantityAmount(aggregatedAmount, opts),
            unit: unitName(details.quantity_unit_stock, aggregatedAmount),
            opened: openedText(num(details.stock_amount_opened_aggregated), opts),
          }
        : null,
    stockValue: formatCurrency(num(details.stock_value), opts),
    location: details.location?.name ?? "",
    lastPurchased: formatTimeago(details.last_purchased || NEVER_DATE, now, { dateOnly: true }),
    lastUsed: formatTimeago(details.last_used || NEVER_DATE, now, { dateOnly: true }),
    lastPrice: priceText(details.last_price, factor, details, opts),
    averagePrice: priceText(details.avg_price, factor, details, opts),
    averageShelfLife: averageShelfLifeText(details.average_shelf_life_days),
    spoilRate: spoilRateText(details.spoil_rate_percent),
    pictureUrl: details.product.picture_file_name
      ? fileUrl("productpictures", details.product.picture_file_name, { picture: { width: 400 } })
      : null,
  };
}

/**
 * Price history chart series: one per store ("Unknown store" when none) in order of first
 * appearance, prices converted to the price unit (`price * qu_conversion_factor_price_to_stock`).
 */
export function buildPriceHistorySeries(
  points: readonly PriceHistoryPoint[],
  details: Pick<ProductDetails, "qu_conversion_factor_price_to_stock">,
): LineSeries[] {
  const factor = toNumberOrNull(details.qu_conversion_factor_price_to_stock) ?? 1;
  const byStore = new Map<string, LinePoint[]>();
  for (const p of points) {
    const key = p.shopping_location?.name || "Unknown store";
    const list = byStore.get(key) ?? [];
    list.push({ x: p.date, y: num(p.price) * factor });
    byStore.set(key, list);
  }
  return [...byStore].map(([label, pts]) => ({ label, points: pts }));
}
