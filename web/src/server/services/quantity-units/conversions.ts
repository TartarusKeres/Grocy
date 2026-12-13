// Owner WP: P2-03
import "server-only";

import type { Repository, RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import {
  resolveConversions,
  sqlEquals,
  type ResolvedConversion,
  type ResolveInput,
  type StoredValue,
} from "./resolve";
import { sqliteRealToText } from "./sqlite-real";

const CACHE = "cache__quantity_unit_conversions_resolved";

function stored(value: unknown): StoredValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return String(value);
}

/**
 * Reads the tables of the view through `repository`, which must return raw stored values
 * (`ctx.repository` in hooks, `createRepository(ctx, { raw: true })` elsewhere).
 */
export async function loadResolveInput(repository: Repository): Promise<ResolveInput> {
  const [conversions, products, quantityUnits] = [
    await repository.find("quantity_unit_conversions"),
    await repository.find("products"),
    await repository.find("quantity_units"),
  ];
  return {
    conversions: conversions.map((c) => ({
      from_qu_id: stored(c.from_qu_id),
      to_qu_id: stored(c.to_qu_id),
      factor: stored(c.factor),
      product_id: stored(c.product_id),
    })),
    products: products.map((p) => ({
      id: p.id,
      qu_id_stock: stored(p.qu_id_stock),
      qu_id_purchase: stored(p.qu_id_purchase),
    })),
    quantityUnits: quantityUnits.map((qu) => ({
      id: qu.id,
      name: stored(qu.name),
      name_plural: stored(qu.name_plural),
    })),
  };
}

/** The live view `quantity_unit_conversions_resolved` (stored values, view order). */
export async function computeResolvedConversions(
  repository: Repository,
): Promise<ResolvedConversion[]> {
  return resolveConversions(await loadResolveInput(repository));
}

/** `path LIKE '%/' || qu || '/%'` (NULL never matches). */
export function pathContains(path: unknown, qu: unknown): boolean {
  if (typeof path !== "string" || qu === null || qu === undefined) return false;
  return path.toLowerCase().includes(`/${String(qu).toLowerCase()}/`);
}

async function insertCacheRows(
  repository: Repository,
  rows: readonly ResolvedConversion[],
): Promise<void> {
  for (const r of rows) {
    await repository.insert(CACHE, {
      product_id: r.product_id,
      from_qu_id: r.from_qu_id,
      from_qu_name: r.from_qu_name,
      from_qu_name_plural: r.from_qu_name_plural,
      to_qu_id: r.to_qu_id,
      to_qu_name: r.to_qu_name,
      to_qu_name_plural: r.to_qu_name_plural,
      // TEXT column: SQLite stores the REAL as its text rendering.
      factor: r.factor === null ? null : sqliteRealToText(r.factor),
      path: r.path,
    } as never);
  }
}

/**
 * The cache refresh of `products_INS` / `products_UPD`: drops the product's cached rows and
 * re-inserts its rows of the view.
 */
export async function refreshProductConversionCache(
  repository: Repository,
  productId: unknown,
): Promise<void> {
  const id = stored(productId);
  if (id === null) return;
  await repository.delete(CACHE, { product_id: id } as never);
  const rows = (await computeResolvedConversions(repository)).filter((r) =>
    sqlEquals(r.product_id, id),
  );
  await insertCacheRows(repository, rows);
}

/**
 * The cache refresh of the `quantity_unit_conversions` triggers: drops every cached row whose
 * path passes through either unit and re-inserts those rows of the view.
 */
export async function refreshUnitConversionCache(
  repository: Repository,
  quIdA: unknown,
  quIdB: unknown,
): Promise<void> {
  const touches = (path: unknown) => pathContains(path, quIdA) || pathContains(path, quIdB);
  const cached = await repository.find(CACHE);
  const stale = cached.filter((r) => touches(r.path)).map((r) => r.id);
  if (stale.length > 0) await repository.delete(CACHE, { id: { $in: stale } } as never);
  const rows = (await computeResolvedConversions(repository)).filter((r) => touches(r.path));
  await insertCacheRows(repository, rows);
}

/** A row of `cache__quantity_unit_conversions_resolved` as services read it. */
export interface ConversionCacheRow {
  readonly id: number;
  readonly product_id: number | null;
  readonly from_qu_id: number | null;
  readonly to_qu_id: number | null;
  readonly factor: number;
  readonly path: string | null;
}

/**
 * The cached conversion `product_id`/`from_qu_id`/`to_qu_id`, like legacy
 * `$this->DB->cache__quantity_unit_conversions_resolved()->where('product_id = :1 AND
 * from_qu_id = :2 AND to_qu_id = :3', …)->fetch()` (StockService, RecipesService): the first
 * matching row in id order, or null.
 */
export async function findConversion(
  ctx: RequestContext,
  productId: number,
  fromQuId: number,
  toQuId: number,
): Promise<ConversionCacheRow | null> {
  const row = await createRepository(ctx).findOne(CACHE, {
    product_id: productId,
    from_qu_id: fromQuId,
    to_qu_id: toQuId,
  } as never);
  if (!row) return null;
  return {
    id: row.id,
    product_id: typeof row.product_id === "number" ? row.product_id : null,
    from_qu_id: typeof row.from_qu_id === "number" ? row.from_qu_id : null,
    to_qu_id: typeof row.to_qu_id === "number" ? row.to_qu_id : null,
    factor: Number(row.factor),
    path: typeof row.path === "string" ? row.path : null,
  };
}

/**
 * The factor that converts an amount in `fromQuId` into `toQuId` for a product
 * (`amount_to = amount_from * factor`), or null when no conversion resolves.
 */
export async function getConversionFactor(
  ctx: RequestContext,
  productId: number,
  fromQuId: number,
  toQuId: number,
): Promise<number | null> {
  return (await findConversion(ctx, productId, fromQuId, toQuId))?.factor ?? null;
}
