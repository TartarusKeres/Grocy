// Owner WP: P2-04
import "server-only";

import { TABLE_SCHEMA, type Repository } from "@/server/contracts";
import { stored } from "./sql";
import {
  compareStored,
  emptyToNull,
  sqlEquals,
  type StoredValue,
} from "@/server/services/quantity-units";

/**
 * The product views computed in TypeScript from raw stored values (`createRepository(ctx, { raw:
 * true })` or `ctx.repository`), with SQL semantics (`''` is not NULL). Output values follow
 * data-model.md: `''` → `null`.
 */

type Raw = Readonly<Record<string, unknown>>;


/** SQLite's text rendering of a stored value (`CAST(x AS TEXT)`, `GROUP_CONCAT`). */
function sqlText(value: StoredValue): string | null {
  if (value === null) return null;
  if (typeof value === "string") return value;
  return String(value);
}

function isActive(product: Raw): boolean {
  return sqlEquals(stored(product.active), 1);
}

/** One row of `product_barcodes_comma_separated`, raw (`''` kept). */
interface CommaSeparatedRow {
  id: StoredValue;
  product_id: StoredValue;
  barcodes: string | null;
}

async function commaSeparatedRaw(repository: Repository): Promise<CommaSeparatedRow[]> {
  const products = (await repository.find("products")) as unknown as Raw[];
  const barcodes = (await repository.find("product_barcodes")) as unknown as Raw[];
  const active = products.filter(isActive);
  const groups = new Map<StoredValue, Raw[]>();
  for (const pb of barcodes) {
    const productId = stored(pb.product_id);
    if (!active.some((p) => sqlEquals(stored(p.id), productId))) continue;
    const group = groups.get(productId);
    if (group) group.push(pb);
    else groups.set(productId, [pb]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => compareStored(a, b))
    .map(([productId, rows]) => {
      const texts = rows.map((r) => sqlText(stored(r.barcode))).filter((t) => t !== null);
      return {
        id: stored(rows[0]?.id),
        product_id: productId,
        barcodes: texts.length > 0 ? texts.join(",") : null,
      };
    });
}

/** The view `product_barcodes_comma_separated` (product id order). */
export async function computeBarcodesCommaSeparated(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  return (await commaSeparatedRaw(repository)).map((r) => ({
    id: emptyToNull(r.id),
    product_id: emptyToNull(r.product_id),
    barcodes: emptyToNull(r.barcodes),
  }));
}

/** The view `product_barcodes_view`: every barcode, then a `grcy:p:<id>` row per product. */
export async function computeProductBarcodesView(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  const barcodes = (await repository.find("product_barcodes")) as unknown as Raw[];
  const products = (await repository.find("products")) as unknown as Raw[];
  return [
    ...barcodes.map((pb) => ({
      id: emptyToNull(stored(pb.id)),
      product_id: emptyToNull(stored(pb.product_id)),
      barcode: emptyToNull(stored(pb.barcode)),
      qu_id: emptyToNull(stored(pb.qu_id)),
      amount: emptyToNull(stored(pb.amount)),
      shopping_location_id: emptyToNull(stored(pb.shopping_location_id)),
      last_price: emptyToNull(stored(pb.last_price)),
      note: emptyToNull(stored(pb.note)),
    })),
    ...products.map((p) => ({
      id: p.id,
      product_id: p.id,
      barcode: `grcy:p:${sqlText(stored(p.id))}`,
      qu_id: emptyToNull(stored(p.qu_id_stock)),
      amount: null,
      shopping_location_id: null,
      last_price: null,
      note: null,
    })),
  ];
}

/** The view `products_resolved`: active products with their parent (or themselves). */
export async function computeProductsResolved(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  const products = (await repository.find("products")) as unknown as Raw[];
  return products.filter(isActive).map((p) => {
    const parent = stored(p.parent_product_id);
    return {
      parent_product_id: emptyToNull(parent === null ? p.id : parent),
      sub_product_id: p.id,
    };
  });
}

const CACHE = "cache__quantity_unit_conversions_resolved";

/** The view `products_view` (`p.*` plus the computed columns, product id order). */
export async function computeProductsView(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  const products = (await repository.find("products")) as unknown as Raw[];
  const cache = (await repository.find(CACHE)) as unknown as Raw[];
  const barcodes = await commaSeparatedRaw(repository);
  const productColumns = TABLE_SCHEMA.products.map((c) => c.name);

  /** `LEFT JOIN cache quc ON p.id = quc.product_id AND p.<unit> = quc.from_qu_id AND …`. */
  const factors = (p: Raw, unit: string): StoredValue[] => {
    const matches = cache.filter(
      (c) =>
        sqlEquals(stored(p.id), stored(c.product_id)) &&
        sqlEquals(stored(p[unit]), stored(c.from_qu_id)) &&
        sqlEquals(stored(p.qu_id_stock), stored(c.to_qu_id)),
    );
    // IFNULL(quc.factor, 1.0): no match (or a NULL factor) gives the REAL 1.0.
    return matches.length === 0 ? [1] : matches.map((c) => stored(c.factor) ?? 1);
  };

  const rows: Record<string, unknown>[] = [];
  for (const p of products) {
    const base: Record<string, unknown> = {};
    for (const column of productColumns) base[column] = emptyToNull(stored(p[column]));
    const hasSubProducts = products.some((c) =>
      sqlEquals(stored(c.parent_product_id), stored(p.id)),
    )
      ? 1
      : 0;
    const bcMatches = barcodes.filter((b) => sqlEquals(stored(p.id), b.product_id));
    const bcValues = bcMatches.length === 0 ? [null] : bcMatches.map((b) => b.barcodes);
    for (const purchase of factors(p, "qu_id_purchase")) {
      for (const consume of factors(p, "qu_id_consume")) {
        for (const price of factors(p, "qu_id_price")) {
          for (const bc of bcValues) {
            rows.push({
              ...base,
              has_sub_products: hasSubProducts,
              qu_factor_purchase_to_stock: emptyToNull(purchase),
              qu_factor_consume_to_stock: emptyToNull(consume),
              qu_factor_price_to_stock: emptyToNull(price),
              barcodes: emptyToNull(bc),
            });
          }
        }
      }
    }
  }
  return rows;
}
