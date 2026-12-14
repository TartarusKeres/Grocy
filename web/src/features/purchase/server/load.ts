// Owner WP: P5-08
import "server-only";

/**
 * Server-side reads of the purchase page: port of `StockController::Purchase` (ADR-011: no
 * userfields). Reads go through the repository (`''` returned as `null`) and read models.
 */
import type {
  QuantityUnitLike,
  ResolvedConversion,
} from "@/components/grocy/product-amount-picker";
import type { PickerProduct } from "@/components/grocy/product-picker";
import type { RequestContext, TableName } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";
import { safeReturnPath } from "@/lib/return-path";

import type { LocationRow, NamedRow, PurchasePageData, PurchaseQuery } from "../types";

type Row = Record<string, unknown>;
type SearchParams = Record<string, string | string[] | undefined>;

const num = (value: unknown): number => (value === null || value === undefined ? 0 : Number(value));
const numOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
};
const strOrNull = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value);

/** SQLite `ORDER BY name COLLATE NOCASE` (ASCII case folding), ties by id. */
export function byNameNoCase(a: NamedRow, b: NamedRow): number {
  const fold = (s: string) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const x = fold(a.name);
  const y = fold(b.name);
  if (x < y) return -1;
  if (x > y) return 1;
  return a.id - b.id;
}

async function rows(ctx: RequestContext, table: TableName, filter?: Row): Promise<Row[]> {
  return (await createRepository(ctx).find(table, filter)) as unknown as Row[];
}

/** A single query parameter (repeated parameters: the last one, like PHP). */
function param(sp: SearchParams, name: string): string | null {
  const value = sp[name];
  const last = Array.isArray(value) ? value.at(-1) : value;
  return last ?? null;
}

/** Only same-origin paths are followed after the shopping list flow. */
function localPath(value: string | null): string | null {
  return safeReturnPath(value);
}

export function readPurchaseQuery(sp: SearchParams): PurchaseQuery {
  const listItem = numOrNull(param(sp, "listitemid"));
  return {
    embedded: sp.embedded !== undefined,
    flow: param(sp, "flow"),
    amount: numOrNull(param(sp, "amount")),
    quId: numOrNull(param(sp, "quId")),
    listItemId: listItem !== null && Number.isInteger(listItem) ? listItem : null,
    returnTo: localPath(param(sp, "returnto")),
  };
}

export async function loadPurchasePage(
  ctx: RequestContext,
  sp: SearchParams,
): Promise<PurchasePageData> {
  const on = (flag: Parameters<RequestContext["config"]["isFeatureEnabled"]>[0]) =>
    ctx.config.isFeatureEnabled(flag);

  const productRows = (await getReadModel("products_view").query(ctx, {
    where: { active: 1, no_own_stock: 0 } as never,
  })) as Row[];
  const products: PickerProduct[] = productRows
    .map((r) => ({ id: num(r.id), name: String(r.name ?? ""), barcodes: strOrNull(r.barcodes) }))
    .sort(byNameNoCase);

  const active = { active: 1 };
  const shoppingLocations = (await rows(ctx, "shopping_locations", active))
    .map((r) => ({ id: num(r.id), name: String(r.name ?? "") }))
    .sort(byNameNoCase);
  const locations: LocationRow[] = (await rows(ctx, "locations", active))
    .map((r) => ({ id: num(r.id), name: String(r.name ?? ""), is_freezer: num(r.is_freezer) }))
    .sort(byNameNoCase);
  const quantityUnits: QuantityUnitLike[] = (await rows(ctx, "quantity_units", active))
    .map((r) => ({
      id: num(r.id),
      name: String(r.name ?? ""),
      name_plural: strOrNull(r.name_plural),
    }))
    .sort(byNameNoCase);

  const conversionRows = (await getReadModel("quantity_unit_conversions_resolved").query(
    ctx,
    {},
  )) as Row[];
  const conversions: ResolvedConversion[] = conversionRows.map((r) => ({
    product_id: numOrNull(r.product_id),
    from_qu_id: numOrNull(r.from_qu_id),
    to_qu_id: numOrNull(r.to_qu_id),
    to_qu_name: strOrNull(r.to_qu_name),
    to_qu_name_plural: strOrNull(r.to_qu_name_plural),
    factor: numOrNull(r.factor),
  }));

  return {
    products,
    shoppingLocations,
    locations,
    quantityUnits,
    conversions,
    flags: {
      priceTracking: on("STOCK_PRICE_TRACKING"),
      locationTracking: on("STOCK_LOCATION_TRACKING"),
      bestBeforeTracking: on("STOCK_BEST_BEFORE_DATE_TRACKING"),
      freezing: on("STOCK_PRODUCT_FREEZING"),
    },
    formatOptions: await getFormatOptions(ctx),
    query: readPurchaseQuery(sp),
  };
}
