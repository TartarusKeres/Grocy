// Owner WP: P2-03
import "server-only";

import { ConstraintError, type Repository } from "@/server/contracts";

import { computeResolvedConversions } from "./conversions";
import { sqlEquals, type StoredValue } from "./resolve";

/** Trigger bodies shared by the P2-03 hooks (SQL semantics on raw stored values). */

function stored(value: unknown): StoredValue {
  if (value === null || value === undefined) return null;
  return typeof value === "number" || typeof value === "string" ? value : String(value);
}

/** A filter value for `column = v`: NULL equals nothing, so it matches no row. */
export function sqlFilterValue(value: unknown): never {
  return (value === null || value === undefined ? { $in: [] } : value) as never;
}

/** A filter for `IFNULL(column, fallback) = IFNULL(value, fallback)`. */
export function ifNullFilter(value: unknown, fallback: number): never {
  return (
    value === null || value === undefined
      ? { $in: [null, fallback] }
      : value === fallback
        ? { $in: [null, fallback] }
        : value
  ) as never;
}

/** SQL `1 / IFNULL(factor, 1)` (division by zero is NULL). */
export function inverseFactor(factor: unknown): number | null {
  const f = factor === null || factor === undefined ? 1 : Number(factor);
  if (!Number.isFinite(f) || f === 0) return null;
  return 1 / f;
}

/** SQL `a != b`: NULL makes it false; values of different storage classes always differ. */
function sqlNotEquals(a: StoredValue, b: StoredValue): boolean {
  if (a === null || b === null) return false;
  return !sqlEquals(a, b);
}

/**
 * Body of `qu_conversions_custom_constraint_INS`/`_UPD` (unique constraints don't include NULL
 * values in SQLite): `RAISE(ABORT, 'QU conversion already exists')` when another conversion has the
 * same units and `IFNULL(product_id, 0)`.
 */
export async function assertConversionIsUnique(
  repository: Repository,
  NEW: { id?: unknown; from_qu_id: unknown; to_qu_id: unknown; product_id?: unknown },
  excludeSelf: boolean,
): Promise<void> {
  const candidates = await repository.find("quantity_unit_conversions", {
    from_qu_id: sqlFilterValue(NEW.from_qu_id),
    to_qu_id: sqlFilterValue(NEW.to_qu_id),
  });
  const product = stored(NEW.product_id) ?? 0;
  const conflict = candidates.some(
    (c) =>
      sqlEquals(stored(c.product_id) ?? 0, product) &&
      (!excludeSelf || sqlNotEquals(c.id, stored(NEW.id))),
  );
  if (conflict) throw new ConstraintError("QU conversion already exists");
}

const PRODUCT_UNITS = ["qu_id_purchase", "qu_id_consume", "qu_id_price"] as const;

/**
 * Body of `products_default_qu_conversions_INS`/`_UPD`: a product-specific 1:1 conversion from
 * the purchase, consume and price unit to the stock unit, each when it differs from the stock unit
 * and no conversion stock unit → that unit resolves yet (checked again after each insert).
 */
export async function createDefaultProductConversions(
  repository: Repository,
  productId: number,
): Promise<void> {
  for (const column of PRODUCT_UNITS) {
    const product = await repository.findById("products", productId);
    if (!product) return;
    const stock = stored(product.qu_id_stock);
    const unit = stored(product[column]);
    if (!sqlNotEquals(stock, unit)) continue;
    const resolved = await computeResolvedConversions(repository);
    const exists = resolved.some(
      (r) =>
        sqlEquals(r.product_id, product.id) &&
        sqlEquals(r.from_qu_id, stock) &&
        sqlEquals(r.to_qu_id, unit),
    );
    if (exists) continue;
    await repository.insert("quantity_unit_conversions", {
      from_qu_id: unit,
      to_qu_id: stock,
      factor: 1,
      product_id: product.id,
    } as never);
  }
}
