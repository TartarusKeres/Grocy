// Owner WP: P5-04
import "server-only";

/**
 * Server-side reads of the master data pages: ports of the `StockController` list and form actions
 * (LocationsList, ShoppingLocationsList, ProductGroupsList, QuantityUnitsList, the matching
 * `…EditForm` actions, QuantityUnitConversionEditForm, QuantityUnitConversionsResolved and
 * QuantityUnitPluralFormTesting). Reads go through the repository; values are returned with `''`
 * as `null` except where the legacy SQL tells `''` from NULL (`product_id IS NULL`).
 */
import type { RequestContext, TableName } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { byNameNoCase, type SimpleEntityTable } from "../entities";
import type {
  ProductRef,
  QuConversionRow,
  QuantityUnitRow,
  ResolvedConversionRow,
  SimpleEntityRow,
} from "../types";

type Row = Record<string, unknown>;

function num(value: unknown): number {
  return typeof value === "number" ? value : Number(value);
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function strOrNull(value: unknown): string | null {
  return value === null || value === undefined ? null : String(value);
}

/** Legacy page argument `new` or an id; anything else finds nothing. */
export function parseObjectId(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}

async function rows(ctx: RequestContext, table: TableName, filter?: Row): Promise<Row[]> {
  return (await createRepository(ctx).find(table, filter)) as unknown as Row[];
}

function toSimple(row: Row): SimpleEntityRow {
  return {
    id: num(row.id),
    name: String(row.name ?? ""),
    description: strOrNull(row.description),
    active: num(row.active ?? 1),
    ...(row.is_freezer === undefined ? {} : { is_freezer: num(row.is_freezer) }),
  };
}

/**
 * Port of `LocationsList` / `ShoppingLocationsList` / `ProductGroupsList`: active rows (all with
 * `include_disabled`), ordered by name (NOCASE). Product groups carry the count of active products.
 */
export async function loadSimpleEntityList(
  ctx: RequestContext,
  table: SimpleEntityTable,
  includeDisabled: boolean,
): Promise<SimpleEntityRow[]> {
  const all = (await rows(ctx, table)).map(toSimple);
  const list = (includeDisabled ? all : all.filter((row) => row.active === 1)).sort(byNameNoCase);
  if (table !== "product_groups") return list;
  const counts = new Map<number, number>();
  for (const product of await rows(ctx, "products", { active: 1 })) {
    const group = numOrNull(product.product_group_id);
    if (group !== null) counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return list.map((row) => ({ ...row, product_count: counts.get(row.id) ?? 0 }));
}

/** The row of an edit form, or `null` when it does not exist. */
export async function loadSimpleEntity(
  ctx: RequestContext,
  table: SimpleEntityTable,
  id: number,
): Promise<SimpleEntityRow | null> {
  const row = await createRepository(ctx).findById(table, id);
  return row ? toSimple(row as unknown as Row) : null;
}

function toQuantityUnit(row: Row): QuantityUnitRow {
  return {
    id: num(row.id),
    name: String(row.name ?? ""),
    name_plural: strOrNull(row.name_plural),
    description: strOrNull(row.description),
    active: num(row.active ?? 1),
  };
}

/** Quantity units ordered by name (NOCASE); only active ones unless `includeDisabled`. */
export async function loadQuantityUnits(
  ctx: RequestContext,
  includeDisabled: boolean,
): Promise<QuantityUnitRow[]> {
  const all = (await rows(ctx, "quantity_units")).map(toQuantityUnit);
  return (includeDisabled ? all : all.filter((row) => row.active === 1)).sort(byNameNoCase);
}

export async function loadQuantityUnit(
  ctx: RequestContext,
  id: number,
): Promise<QuantityUnitRow | null> {
  const row = await createRepository(ctx).findById("quantity_units", id);
  return row ? toQuantityUnit(row as unknown as Row) : null;
}

function toConversion(row: Row): QuConversionRow {
  return {
    id: num(row.id),
    from_qu_id: num(row.from_qu_id),
    to_qu_id: num(row.to_qu_id),
    factor: num(row.factor),
    product_id: numOrNull(row.product_id),
  };
}

/**
 * Default conversions of a unit (`QuantityUnitEditForm`): `from_qu_id = :id AND product_id IS NULL`.
 * A `product_id` stored as `''` is not NULL in SQL, so those rows are not listed (raw read).
 */
export async function loadDefaultConversions(
  ctx: RequestContext,
  quId: number,
): Promise<QuConversionRow[]> {
  const raw = (await createRepository(ctx, { raw: true }).find("quantity_unit_conversions", {
    from_qu_id: quId,
  })) as unknown as Row[];
  return raw
    .filter((row) => row.product_id === null || row.product_id === undefined)
    .map(toConversion);
}

export async function loadConversion(
  ctx: RequestContext,
  id: number,
): Promise<QuConversionRow | null> {
  const row = await createRepository(ctx).findById("quantity_unit_conversions", id);
  return row ? toConversion(row as unknown as Row) : null;
}

export async function loadProductRef(ctx: RequestContext, id: number): Promise<ProductRef | null> {
  const row = (await createRepository(ctx).findById("products", id)) as unknown as Row | null;
  if (!row) return null;
  return { id: num(row.id), name: String(row.name ?? ""), qu_id_stock: numOrNull(row.qu_id_stock) };
}

/**
 * Port of `QuantityUnitConversionsResolved`: rows of `cache__quantity_unit_conversions_resolved`
 * for the product, or with `product_id IS NULL` (default conversions) without one.
 */
export async function loadResolvedConversions(
  ctx: RequestContext,
  productId: number | null,
): Promise<ResolvedConversionRow[]> {
  const raw = (await createRepository(ctx, { raw: true }).find(
    "cache__quantity_unit_conversions_resolved",
  )) as unknown as Row[];
  return raw
    .filter((row) =>
      productId === null
        ? row.product_id === null || row.product_id === undefined
        : numOrNull(row.product_id) === productId,
    )
    .map((row) => ({
      id: num(row.id),
      from_qu_id: numOrNull(row.from_qu_id),
      to_qu_id: numOrNull(row.to_qu_id),
      factor: numOrNull(row.factor),
    }));
}
