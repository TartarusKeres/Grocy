// Owner WP: P2-05
import "server-only";

import { NotFoundError, type RequestContext, type TableRow } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";

import { col, ifNull, is, out } from "./sql";
import {
  StockData,
  computeStockCurrentLocationContent,
  computeStockCurrentLocations,
  stockCurrentRaw,
  stockMissingProductsRaw,
  stockNextUseRaw,
  type StockCurrentRaw,
} from "./views";

/**
 * Read services of current stock: ports of the `StockService::Get*` methods. Rows are output rows
 * (data-model.md: `''` → `null`); products are `products` rows as the legacy API returns them.
 */

type Product = TableRow<"products">;
type Row = Record<string, StoredValue>;

/** A `stock_current` row with its product (legacy `GetCurrentStock`). */
export type CurrentStockRow = Omit<StockCurrentRaw, "product_id"> & {
  product_id: number;
  product: Product;
};

/** A `stock_missing_products` row with its product (legacy `GetMissingProducts`). */
export interface MissingProductRow {
  id: StoredValue;
  name: StoredValue;
  amount_missing: StoredValue;
  is_partly_in_stock: StoredValue;
  product?: Product;
}

function outRow(row: Readonly<Record<string, StoredValue>>): Row {
  const o: Row = {};
  for (const [k, v] of Object.entries(row)) o[k] = out(v);
  return o;
}

async function productsById(
  ctx: RequestContext,
): Promise<(id: StoredValue) => Product | undefined> {
  const products = await createRepository(ctx).find("products");
  return (id) => products.find((p) => sqlEquals(p.id, id));
}

/**
 * Port of StockService::GetCurrentStock. `where` stands for the legacy `$customWhere` SQL (applied to
 * stored `stock_current` rows). Like the legacy `PDO::FETCH_GROUP`, only the first row per product
 * is kept.
 */
export async function getCurrentStock(
  ctx: RequestContext,
  where: (row: StockCurrentRaw) => boolean = () => true,
): Promise<CurrentStockRow[]> {
  const rows = (await stockCurrentRaw(createRepository(ctx, { raw: true }))).filter(where);
  const product = await productsById(ctx);
  const result: CurrentStockRow[] = [];
  for (const row of rows) {
    if (result.some((r) => sqlEquals(r.product_id, row.product_id))) continue;
    const { product_id: productId, ...rest } = row;
    const p = product(productId);
    if (!p) continue;
    result.push({
      ...(outRow(rest) as Omit<StockCurrentRaw, "product_id">),
      product_id: p.id,
      product: p,
    });
  }
  return result;
}

/** SQLite `date('now', '<days> days')` (UTC, like SQLite's `now`). */
function sqliteDate(ctx: RequestContext, days = 0): string {
  const now = ctx.clock.now();
  return new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** SQL `text <= text` / `>=` / `<` on stored values (NULL is false; numbers sort before text). */
const cmp = (a: StoredValue, b: string) => (a === null ? null : compareStored(a, b));

/** Port of StockService::GetDueProducts. */
export async function getDueProducts(
  ctx: RequestContext,
  days = 5,
  excludeOverdue = false,
): Promise<CurrentStockRow[]> {
  const limit = sqliteDate(ctx, days);
  const today = sqliteDate(ctx);
  return getCurrentStock(ctx, (r) => {
    const toLimit = cmp(r.best_before_date, limit);
    if (toLimit === null || toLimit > 0) return false;
    if (!excludeOverdue) return true;
    const toToday = cmp(r.best_before_date, today);
    return toToday !== null && toToday >= 0;
  });
}

/** Port of StockService::GetExpiredProducts (`best_before_date < date() AND due_type = 2`). */
export async function getExpiredProducts(ctx: RequestContext): Promise<CurrentStockRow[]> {
  const today = sqliteDate(ctx);
  return getCurrentStock(ctx, (r) => {
    const c = cmp(r.best_before_date, today);
    return c !== null && c < 0 && is(r.due_type, 2);
  });
}

/** Port of StockService::GetMissingProducts. */
export async function getMissingProducts(ctx: RequestContext): Promise<MissingProductRow[]> {
  const rows = await stockMissingProductsRaw(createRepository(ctx, { raw: true }));
  const product = await productsById(ctx);
  return rows.map((r) => {
    const p = product(r.id ?? null);
    const row = outRow(r) as unknown as MissingProductRow;
    return p ? { ...row, product: p } : row;
  });
}

/** Port of StockService::GetCurrentStockLocations. */
export async function getCurrentStockLocations(ctx: RequestContext): Promise<Row[]> {
  return computeStockCurrentLocations(createRepository(ctx, { raw: true }));
}

/** One row of StockService::GetCurrentStockLocationContent. */
export interface LocationContentRow {
  location_id: StoredValue;
  product_id: StoredValue;
  amount: StoredValue;
  amount_opened: StoredValue;
}

/**
 * Port of StockService::GetCurrentStockLocationContent: active products (`ORDER BY p.name`) joined
 * with `stock_current_location_content`; with `includeOutOfStockProductsAtTheDefaultLocation`
 * (LEFT JOIN) products without stock appear at their default location with amount 0.
 */
export async function getCurrentStockLocationContent(
  ctx: RequestContext,
  includeOutOfStockProductsAtTheDefaultLocation = false,
): Promise<LocationContentRow[]> {
  const d = new StockData(createRepository(ctx, { raw: true }));
  const products = (await d.table("products"))
    .filter((p) => is(col(p, "active"), 1))
    .sort((a, b) => compareStored(col(a, "name"), col(b, "name")));
  const content = await computeStockCurrentLocationContent(d);
  const rows: LocationContentRow[] = [];
  for (const p of products) {
    const matches = content.filter((c) => sqlEquals(c.product_id ?? null, col(p, "id")));
    if (matches.length === 0 && !includeOutOfStockProductsAtTheDefaultLocation) continue;
    for (const c of matches.length === 0 ? [undefined] : matches) {
      rows.push({
        location_id: out(ifNull(c?.location_id ?? null, col(p, "location_id"))),
        product_id: out(col(p, "id")),
        amount: ifNull(c?.amount ?? null, 0),
        amount_opened: ifNull(c?.amount_opened ?? null, 0),
      });
    }
  }
  return rows;
}

/** Ids of `productId` and its sub products (legacy `allowSubproductSubstitution`). */
async function productIds(
  d: StockData,
  productId: number,
  allowSubproductSubstitution: boolean,
): Promise<StoredValue[]> {
  if (!allowSubproductSubstitution) return [productId];
  const subs = (await d.table("products"))
    .filter((p) => is(col(p, "active"), 1))
    .filter((p) => sqlEquals(ifNull(col(p, "parent_product_id"), col(p, "id")), productId))
    .map((p) => col(p, "id"));
  return [productId, ...subs];
}

/** Options of {@link getProductStockEntries}. */
export interface ProductStockEntriesOptions {
  readonly locationId?: number | null;
  readonly excludeOpened?: boolean;
  readonly allowSubproductSubstitution?: boolean;
}

/**
 * Port of StockService::GetProductStockEntries: `stock_next_use` rows (default consume order:
 * default consume location first, opened first, then first due, then first in).
 */
export async function getProductStockEntries(
  ctx: RequestContext,
  productId: number,
  options: ProductStockEntriesOptions = {},
): Promise<Row[]> {
  const d = new StockData(createRepository(ctx, { raw: true }));
  const ids = await productIds(d, productId, options.allowSubproductSubstitution ?? false);
  const rows = await stockNextUseRaw(d);
  return rows
    .filter((r) => ids.some((id) => sqlEquals(r.product_id ?? null, id)))
    .filter((r) =>
      options.excludeOpened
        ? is(r.open ?? null, 0)
        : is(r.open ?? null, 0) || is(r.open ?? null, 1),
    )
    .filter(
      (r) =>
        options.locationId === undefined ||
        options.locationId === null ||
        sqlEquals(r.location_id ?? null, options.locationId),
    )
    .map(outRow);
}

/** Port of StockService::GetProductStockLocations (`stock_current_locations` of the product). */
export async function getProductStockLocations(
  ctx: RequestContext,
  productId: number,
  allowSubproductSubstitution = false,
): Promise<Row[]> {
  const d = new StockData(createRepository(ctx, { raw: true }));
  const ids = await productIds(d, productId, allowSubproductSubstitution);
  return (await computeStockCurrentLocations(d)).filter((r) =>
    ids.some((id) => sqlEquals(r.product_id ?? null, id)),
  );
}

/** Port of StockService::GetLocationStockEntries. */
export async function getLocationStockEntries(
  ctx: RequestContext,
  locationId: number,
): Promise<TableRow<"stock">[]> {
  const repository = createRepository(ctx);
  // services/StockService.php:922 (LocationExists: active locations only)
  if (!(await repository.findOne("locations", { id: locationId, active: 1 }))) {
    throw new NotFoundError("Location does not exist");
  }
  return repository.find("stock", { location_id: locationId });
}

/** Port of StockService::GetStockEntry. */
export async function getStockEntry(
  ctx: RequestContext,
  entryId: number,
): Promise<TableRow<"stock"> | null> {
  return createRepository(ctx).findOne("stock", { id: entryId });
}

/** Port of StockService::GetProductDetails (the `/stock/products/{id}` payload). */
export async function getProductDetails(
  ctx: RequestContext,
  productId: number,
): Promise<Record<string, unknown>> {
  const repository = createRepository(ctx);
  const product = await repository.findOne("products", { id: productId, active: 1 });
  if (!product) {
    // services/StockService.php:790
    throw new NotFoundError("Product does not exist or is inactive");
  }
  const found = (await getCurrentStock(ctx)).find((r) => sqlEquals(r.product_id, productId));
  const current = found && (({ product: _product, ...rest }) => rest)(found);
  const stockRow: Partial<Record<string, StoredValue>> = current ?? {
    amount: 0,
    value: 0,
    amount_opened: 0,
    amount_aggregated: 0,
    amount_opened_aggregated: 0,
    is_aggregated_amount: 0,
  };
  // Lazy: the read-model registry imports this module.
  const { getReadModel } = await import("@/server/readmodels");
  const details = ((
    await getReadModel("uihelper_product_details").query(ctx, {
      where: { id: productId } as never,
    })
  )[0] ?? {}) as Record<string, unknown>;
  const unit = (id: unknown) =>
    typeof id === "number" ? repository.findById("quantity_units", id) : Promise.resolve(null);
  const location = (id: unknown) =>
    typeof id === "number" ? repository.findById("locations", id) : Promise.resolve(null);
  const d = (key: string) => details[key] ?? null;

  return {
    product,
    product_barcodes: await repository.find("product_barcodes", { product_id: productId }),
    last_purchased: d("last_purchased_date"),
    last_used: d("last_used_date"),
    stock_amount: stockRow.amount ?? null,
    stock_value: stockRow.value ?? null,
    stock_amount_opened: stockRow.amount_opened ?? null,
    stock_amount_aggregated: stockRow.amount_aggregated ?? null,
    stock_amount_opened_aggregated: stockRow.amount_opened_aggregated ?? null,
    quantity_unit_stock: await unit(product.qu_id_stock),
    default_quantity_unit_purchase: await unit(product.qu_id_purchase),
    default_quantity_unit_consume: await unit(product.qu_id_consume),
    quantity_unit_price: await unit(product.qu_id_price),
    last_price: d("last_purchased_price"),
    avg_price: d("average_price"),
    oldest_price: d("current_price"), // Deprecated (legacy)
    current_price: d("current_price"),
    last_shopping_location_id: d("last_purchased_shopping_location_id"),
    default_shopping_location_id: product.shopping_location_id,
    next_due_date: d("next_due_date"),
    location: await location(product.location_id),
    average_shelf_life_days: d("average_shelf_life_days"),
    spoil_rate_percent: d("spoil_rate"),
    is_aggregated_amount: stockRow.is_aggregated_amount ?? null,
    has_childs: Boolean(d("has_childs")),
    // PHP `!empty()`: 0, null and '' mean "none".
    default_consume_location: product.default_consume_location_id
      ? await location(product.default_consume_location_id)
      : null,
    qu_conversion_factor_purchase_to_stock: d("qu_factor_purchase_to_stock"),
    qu_conversion_factor_price_to_stock: d("qu_factor_price_to_stock"),
  };
}
