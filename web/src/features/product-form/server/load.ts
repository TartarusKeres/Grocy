// Owner WP: P5-06
import "server-only";

/**
 * Server-side reads of the product form: port of `StockController::ProductEditForm`
 * (ADR-011: no userfields). Reads go through the repository (`''` returned as `null`).
 */
import type { RequestContext, TableName } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { getReadModel } from "@/server/readmodels";

import type {
  NamedRow,
  ParentProductOption,
  ProductBarcodeRow,
  ProductFormData,
  ProductFormFlags,
  ProductPresets,
  ProductQuConversionRow,
  ProductRow,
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
export function byNameNoCase(a: NamedRow, b: NamedRow): number {
  const x = a.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const y = b.name.replace(/[A-Z]/g, (c) => c.toLowerCase());
  if (x < y) return -1;
  if (x > y) return 1;
  return a.id - b.id;
}

/** SQLite `ORDER BY name` (binary). */
function byNameBinary(a: NamedRow, b: NamedRow): number {
  if (a.name < b.name) return -1;
  if (a.name > b.name) return 1;
  return a.id - b.id;
}

async function rows(ctx: RequestContext, table: TableName, filter?: Row): Promise<Row[]> {
  return (await createRepository(ctx).find(table, filter)) as unknown as Row[];
}

function named(row: Row): NamedRow {
  return { id: num(row.id), name: String(row.name ?? "") };
}

function quantityUnit(row: Row): QuantityUnitRef {
  return { ...named(row), name_plural: strOrNull(row.name_plural) };
}

/** Legacy page argument: `new` or an integer id; anything else is not found. */
export function parseProductId(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}

export function toProductRow(row: Row): ProductRow {
  return {
    id: num(row.id),
    name: String(row.name ?? ""),
    description: strOrNull(row.description),
    product_group_id: numOrNull(row.product_group_id),
    active: num(row.active, 1),
    location_id: numOrNull(row.location_id),
    shopping_location_id: numOrNull(row.shopping_location_id),
    qu_id_purchase: numOrNull(row.qu_id_purchase),
    qu_id_stock: numOrNull(row.qu_id_stock),
    qu_id_consume: numOrNull(row.qu_id_consume),
    qu_id_price: numOrNull(row.qu_id_price),
    min_stock_amount: num(row.min_stock_amount),
    default_best_before_days: num(row.default_best_before_days),
    default_best_before_days_after_open: num(row.default_best_before_days_after_open),
    default_best_before_days_after_freezing: num(row.default_best_before_days_after_freezing),
    default_best_before_days_after_thawing: num(row.default_best_before_days_after_thawing),
    enable_tare_weight_handling: num(row.enable_tare_weight_handling),
    tare_weight: num(row.tare_weight),
    not_check_stock_fulfillment_for_recipes: num(row.not_check_stock_fulfillment_for_recipes),
    parent_product_id: numOrNull(row.parent_product_id),
    calories: numOrNull(row.calories),
    cumulate_min_stock_amount_of_sub_products: num(row.cumulate_min_stock_amount_of_sub_products),
    due_type: num(row.due_type, 1),
    quick_consume_amount: num(row.quick_consume_amount, 1),
    quick_open_amount: num(row.quick_open_amount, 1),
    hide_on_stock_overview: num(row.hide_on_stock_overview),
    should_not_be_frozen: num(row.should_not_be_frozen),
    treat_opened_as_out_of_stock: num(row.treat_opened_as_out_of_stock),
    no_own_stock: num(row.no_own_stock),
    picture_file_name: strOrNull(row.picture_file_name) || null,
    default_consume_location_id: numOrNull(row.default_consume_location_id),
    move_on_open: num(row.move_on_open),
    disable_open: num(row.disable_open),
    default_purchase_price_type: num(row.default_purchase_price_type, 1),
  };
}

export function readFlags(ctx: RequestContext): ProductFormFlags {
  const on = (flag: Parameters<RequestContext["config"]["isFeatureEnabled"]>[0]) =>
    ctx.config.isFeatureEnabled(flag);
  return {
    stock: on("STOCK"),
    locationTracking: on("STOCK_LOCATION_TRACKING"),
    priceTracking: on("STOCK_PRICE_TRACKING"),
    bestBeforeTracking: on("STOCK_BEST_BEFORE_DATE_TRACKING"),
    openedTracking: on("STOCK_PRODUCT_OPENED_TRACKING"),
    freezing: on("STOCK_PRODUCT_FREEZING"),
    recipes: on("RECIPES"),
  };
}

/** Legacy `BoolVal` of a user setting. */
function boolSetting(value: unknown): boolean {
  if (typeof value === "string") return ["1", "true", "on", "yes"].includes(value.toLowerCase());
  return Boolean(value);
}

export async function readPresets(ctx: RequestContext): Promise<ProductPresets> {
  const get = (key: string) => ctx.userSettings.get(key);
  return {
    location_id: num(await get("product_presets_location_id"), -1),
    product_group_id: num(await get("product_presets_product_group_id"), -1),
    qu_id: num(await get("product_presets_qu_id"), -1),
    default_due_days: num(await get("product_presets_default_due_days"), 0),
    treat_opened_as_out_of_stock: boolSetting(
      await get("product_presets_treat_opened_as_out_of_stock"),
    ),
  };
}

/**
 * Legacy `quantityunitsReferenced` (edit mode): units with a resolved conversion for the product,
 * or every unit while the product has no stock journal. Units are not filtered by `active`, like
 * legacy. Until the resolved-conversions read model (P2-03) exists, the active units are offered.
 */
async function referencedUnits(
  ctx: RequestContext,
  productId: number,
  activeUnits: readonly QuantityUnitRef[],
): Promise<QuantityUnitRef[]> {
  const all = (await rows(ctx, "quantity_units")).map(quantityUnit);
  const hasJournal =
    (await createRepository(ctx).count("stock_log", { product_id: productId })) > 0;
  if (!hasJournal) return all.sort(byNameNoCase);
  const model = getReadModel("quantity_unit_conversions_resolved");
  if (model.stub) return [...activeUnits];
  const resolved = (await model.query(ctx, { where: { product_id: productId } as never })) as Row[];
  const ids = new Set(resolved.map((r) => num(r.to_qu_id)));
  return all.filter((u) => ids.has(u.id)).sort(byNameNoCase);
}

/** Port of `StockController::ProductEditForm`; `null` when the product does not exist. */
export async function loadProductFormData(
  ctx: RequestContext,
  id: number | "new",
): Promise<ProductFormData | null> {
  const repo = createRepository(ctx);
  let product: ProductRow | null = null;
  if (id !== "new") {
    const row = await repo.findById("products", id);
    if (!row) return null;
    product = toProductRow(row as unknown as Row);
  }

  const active = { active: 1 };
  // Legacy orders locations by name only in create mode, NOCASE in edit mode.
  const locations = (await rows(ctx, "locations", active))
    .map(named)
    .sort(product ? byNameNoCase : byNameBinary);
  const shoppingLocations = (await rows(ctx, "shopping_locations", active))
    .map(named)
    .sort(byNameNoCase);
  const productGroups = (await rows(ctx, "product_groups", active)).map(named).sort(byNameNoCase);
  const quantityUnits = (await rows(ctx, "quantity_units", active))
    .map(quantityUnit)
    .sort(byNameNoCase);

  const parentProducts: ParentProductOption[] = (await rows(ctx, "products", active))
    .filter((r) => numOrNull(r.parent_product_id) === null && num(r.id) !== product?.id)
    .map((r) => ({
      ...named(r),
      cumulate_min_stock_amount_of_sub_products: num(r.cumulate_min_stock_amount_of_sub_products),
    }))
    .sort(byNameNoCase);

  let barcodes: ProductBarcodeRow[] = [];
  let conversions: ProductQuConversionRow[] = [];
  let isParentOfOthers = false;
  let selectableQuantityUnits = quantityUnits;
  if (product) {
    const productId = product.id;
    isParentOfOthers = (await repo.count("products", { parent_product_id: productId })) > 0;
    barcodes = (await rows(ctx, "product_barcodes", { product_id: productId }))
      .map((r) => ({
        id: num(r.id),
        product_id: numOrNull(r.product_id),
        barcode: String(r.barcode ?? ""),
        qu_id: numOrNull(r.qu_id),
        amount: numOrNull(r.amount),
        shopping_location_id: numOrNull(r.shopping_location_id),
        last_price: numOrNull(r.last_price),
        note: strOrNull(r.note),
      }))
      .sort((a, b) => (a.barcode < b.barcode ? -1 : a.barcode > b.barcode ? 1 : a.id - b.id));
    conversions = (await rows(ctx, "quantity_unit_conversions", { product_id: productId })).map(
      (r) => ({
        id: num(r.id),
        product_id: numOrNull(r.product_id),
        from_qu_id: num(r.from_qu_id),
        to_qu_id: num(r.to_qu_id),
        factor: num(r.factor),
      }),
    );
    selectableQuantityUnits = await referencedUnits(ctx, productId, quantityUnits);
  }

  return {
    product,
    locations,
    shoppingLocations,
    productGroups,
    quantityUnits,
    selectableQuantityUnits,
    parentProducts,
    isParentOfOthers,
    barcodes,
    conversions,
    presets: await readPresets(ctx),
    flags: readFlags(ctx),
    formatOptions: await getFormatOptions(ctx),
  };
}
