// Owner WP: P5-05
import "server-only";

/**
 * Server-side reads of the products list and the product barcode form: ports of
 * `StockController::ProductsList` and `StockController::ProductBarcodesEditForm` (ADR-011: no
 * userfields). Reads go through the repository (`''` returned as `null`) and the read models.
 */
import type { ResolvedConversion } from "@/components/grocy/product-amount-picker";
import type { RequestContext, TableName } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";

import type {
  BarcodeFormData,
  NamedRef,
  ProductBarcode,
  ProductListRow,
  ProductsListData,
  ProductsListQuery,
  QuantityUnitRef,
} from "../types";

type Row = Record<string, unknown>;

function num(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === "") return fallback;
  const n = Number(value);
  return Number.isNaN(n) ? fallback : n;
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

/** SQLite `ORDER BY name COLLATE NOCASE` (ASCII case folding), ties by id. */
export function byNameNoCase(a: NamedRef, b: NamedRef): number {
  const x = a.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = b.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  if (x < y) return -1;
  if (x > y) return 1;
  return a.id - b.id;
}

async function rows(ctx: RequestContext, table: TableName, filter?: Row): Promise<Row[]> {
  return (await createRepository(ctx).find(table, filter)) as unknown as Row[];
}

function named(row: Row): NamedRef {
  return { id: num(row.id), name: String(row.name ?? "") };
}

function quantityUnit(row: Row): QuantityUnitRef {
  return { ...named(row), name_plural: strOrNull(row.name_plural) };
}

/** Legacy page argument: `new` or an integer id; anything else is not found. */
export function parsePageId(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}

/** Ids of products with `stock_current.amount_aggregated > 0` (legacy status filter subquery). */
async function productIdsInStock(ctx: RequestContext): Promise<Set<number>> {
  const stock = (await getReadModel("stock_current").query(ctx, {})) as Row[];
  return new Set(stock.filter((r) => num(r.amount_aggregated) > 0).map((r) => num(r.product_id)));
}

/** Port of `StockController::ProductsList`. */
export async function loadProductsList(
  ctx: RequestContext,
  query: ProductsListQuery,
): Promise<ProductsListData> {
  let products = await rows(ctx, "products");
  if (!query.includeDisabled) products = products.filter((p) => num(p.active, 1) === 1);
  if (query.status === "only_in_stock" || query.status === "only_out_of_stock") {
    const inStock = await productIdsInStock(ctx);
    const wanted = query.status === "only_in_stock";
    products = products.filter((p) => inStock.has(num(p.id)) === wanted);
  }

  // Name lookups: legacy looks locations, units and stores up among all rows, groups among the
  // active ones (an inactive group shows nothing; an unknown unit shows an empty cell).
  const names = async (table: TableName, filter?: Row) =>
    new Map((await rows(ctx, table, filter)).map((r) => [num(r.id), String(r.name ?? "")]));
  const locations = await names("locations");
  const units = await names("quantity_units");
  const stores = await names("shopping_locations");
  const productGroups = (await rows(ctx, "product_groups", { active: 1 }))
    .map(named)
    .sort(byNameNoCase);
  const groups = new Map(productGroups.map((g) => [g.id, g.name]));
  const nameOf = (map: Map<number, string>, id: number | null) =>
    id === null ? "" : (map.get(id) ?? "");

  const list: ProductListRow[] = products
    .map((p) => {
      const locationId = numOrNull(p.location_id);
      const groupId = numOrNull(p.product_group_id);
      return {
        id: num(p.id),
        name: String(p.name ?? ""),
        active: num(p.active, 1),
        picture_file_name: strOrNull(p.picture_file_name) || null,
        location_id: locationId,
        location_name: nameOf(locations, locationId),
        min_stock_amount: num(p.min_stock_amount),
        qu_purchase_name: nameOf(units, numOrNull(p.qu_id_purchase)),
        qu_stock_name: nameOf(units, numOrNull(p.qu_id_stock)),
        product_group_id: groupId,
        product_group_name: nameOf(groups, groupId),
        shopping_location_name: nameOf(stores, numOrNull(p.shopping_location_id)),
      };
    })
    .sort(byNameNoCase);

  return {
    products: list,
    productGroups,
    flags: {
      locationTracking: ctx.config.isFeatureEnabled("STOCK_LOCATION_TRACKING"),
      priceTracking: ctx.config.isFeatureEnabled("STOCK_PRICE_TRACKING"),
    },
    formatOptions: await getFormatOptions(ctx),
  };
}

function toBarcode(row: Row): ProductBarcode {
  return {
    id: num(row.id),
    product_id: numOrNull(row.product_id),
    barcode: String(row.barcode ?? ""),
    qu_id: numOrNull(row.qu_id),
    amount: numOrNull(row.amount),
    shopping_location_id: numOrNull(row.shopping_location_id),
    note: strOrNull(row.note),
  };
}

/**
 * Port of `StockController::ProductBarcodesEditForm`; `null` when the barcode (edit mode) does
 * not exist. `productId` is the `?product=` parameter.
 */
export async function loadBarcodeFormData(
  ctx: RequestContext,
  id: number | "new",
  productId: number | null,
): Promise<BarcodeFormData | null> {
  const repo = createRepository(ctx);
  let barcode: ProductBarcode | null = null;
  if (id !== "new") {
    const row = await repo.findById("product_barcodes", id);
    if (!row) return null;
    barcode = toBarcode(row as unknown as Row);
  }

  // Legacy reads only `?product=`; without it the edit mode falls back to the barcode's own
  // product (decision `p5-05-products-pages`).
  const ownerId = productId ?? barcode?.product_id ?? null;
  let product: BarcodeFormData["product"] = null;
  if (ownerId !== null) {
    const row = (await repo.findById("products", ownerId)) as unknown as Row | null;
    if (row) {
      product = {
        id: num(row.id),
        name: String(row.name ?? ""),
        qu_id_purchase: numOrNull(row.qu_id_purchase),
      };
    }
  }

  let conversions: ResolvedConversion[] = [];
  if (product) {
    const resolved = (await getReadModel("quantity_unit_conversions_resolved").query(ctx, {
      where: { product_id: product.id } as never,
    })) as Row[];
    conversions = resolved.map((r) => ({
      product_id: numOrNull(r.product_id),
      from_qu_id: numOrNull(r.from_qu_id),
      to_qu_id: numOrNull(r.to_qu_id),
      to_qu_name: strOrNull(r.to_qu_name),
      to_qu_name_plural: strOrNull(r.to_qu_name_plural),
      factor: numOrNull(r.factor),
    }));
  }

  return {
    barcode,
    product,
    shoppingLocations: (await rows(ctx, "shopping_locations", { active: 1 }))
      .map(named)
      .sort(byNameNoCase),
    quantityUnits: (await rows(ctx, "quantity_units")).map(quantityUnit).sort(byNameNoCase),
    conversions,
    priceTracking: ctx.config.isFeatureEnabled("STOCK_PRICE_TRACKING"),
  };
}
