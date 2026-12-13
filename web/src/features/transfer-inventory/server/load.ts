// Owner WP: P5-10
import "server-only";

/**
 * Server-side reads of the transfer and inventory pages: ports of `StockController::Transfer` and
 * `StockController::Inventory` (ADR-011: no userfields, no stock label type). The quantity units
 * and resolved conversions the legacy views embed are loaded by the amount picker on demand.
 */
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";

import type {
  BookingFlags,
  BookingLocation,
  BookingProduct,
  InventoryPageData,
  NamedEntity,
  TransferPageData,
} from "../types";

type Row = Record<string, unknown>;

function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
}

/** SQLite `ORDER BY name COLLATE NOCASE` (ASCII case folding), ties by id. */
export function byNameNoCase(a: NamedEntity, b: NamedEntity): number {
  const x = a.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = b.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  if (x < y) return -1;
  if (x > y) return 1;
  return a.id - b.id;
}

/** Legacy `BoolVal` of a user setting. */
function boolSetting(value: unknown): boolean {
  if (typeof value === "string") return ["1", "true", "on", "yes"].includes(value.toLowerCase());
  return Boolean(value);
}

/** `products_view WHERE active = 1 AND no_own_stock = 0 ORDER BY name COLLATE NOCASE`. */
async function bookableProducts(
  ctx: RequestContext,
  onlyIds?: ReadonlySet<number>,
): Promise<BookingProduct[]> {
  const rows = (await getReadModel("products_view").query(ctx)) as Row[];
  return rows
    .filter((r) => num(r.active) === 1 && num(r.no_own_stock) === 0)
    .filter((r) => !onlyIds || onlyIds.has(num(r.id)))
    .map((r) => ({
      id: num(r.id),
      name: String(r.name ?? ""),
      barcodes: r.barcodes === null || r.barcodes === undefined ? null : String(r.barcodes),
    }))
    .sort(byNameNoCase);
}

/** `locations WHERE active = 1 ORDER BY name COLLATE NOCASE`. */
async function activeLocations(ctx: RequestContext): Promise<BookingLocation[]> {
  const rows = (await createRepository(ctx).find("locations", { active: 1 })) as unknown as Row[];
  return rows
    .map((r) => ({ id: num(r.id), name: String(r.name ?? ""), is_freezer: num(r.is_freezer) }))
    .sort(byNameNoCase);
}

/** `shopping_locations WHERE active = 1 ORDER BY name COLLATE NOCASE`. */
async function activeShoppingLocations(ctx: RequestContext): Promise<NamedEntity[]> {
  const rows = (await createRepository(ctx).find("shopping_locations", {
    active: 1,
  })) as unknown as Row[];
  return rows.map((r) => ({ id: num(r.id), name: String(r.name ?? "") })).sort(byNameNoCase);
}

/** Port of `StockController::Transfer`: only products with stock (`amount_aggregated > 0`). */
export async function loadTransferData(ctx: RequestContext): Promise<TransferPageData> {
  const stock = (await getReadModel("stock_current").query(ctx)) as Row[];
  const inStock = new Set(
    stock.filter((r) => num(r.amount_aggregated) > 0).map((r) => num(r.product_id)),
  );
  return {
    products: await bookableProducts(ctx, inStock),
    locations: await activeLocations(ctx),
    formatOptions: await getFormatOptions(ctx),
    defaultTransferAmount: num(await ctx.userSettings.get("stock_default_transfer_amount"), 1),
  };
}

function readFlags(ctx: RequestContext): BookingFlags {
  return {
    locationTracking: ctx.config.isFeatureEnabled("STOCK_LOCATION_TRACKING"),
    priceTracking: ctx.config.isFeatureEnabled("STOCK_PRICE_TRACKING"),
    bestBeforeTracking: ctx.config.isFeatureEnabled("STOCK_BEST_BEFORE_DATE_TRACKING"),
  };
}

/** Port of `StockController::Inventory`. */
export async function loadInventoryData(ctx: RequestContext): Promise<InventoryPageData> {
  return {
    products: await bookableProducts(ctx),
    locations: await activeLocations(ctx),
    shoppingLocations: await activeShoppingLocations(ctx),
    formatOptions: await getFormatOptions(ctx),
    flags: readFlags(ctx),
    showPurchasedDate: boolSetting(await ctx.userSettings.get("show_purchased_date_on_purchase")),
  };
}
