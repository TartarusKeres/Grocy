// Owner WP: P2-03
import "server-only";

import { compareStored, sqlEquals, type ResolveInput, type StoredValue } from "./resolve";

/** A row of `quantity_units_resolved` (stored values). */
export interface QuantityUnitsResolvedRow {
  readonly id: -1;
  readonly qu_id: number;
  readonly related_qu_id: StoredValue;
  readonly factor: StoredValue;
}

/**
 * Port of the view `quantity_units_resolved` (migrations/0126.sql): every unit with each of its
 * default conversions (`product_id IS NULL`), in conversion (rowid) order (SQLite scans
 * the conversions and looks the unit up).
 */
export function computeQuantityUnitsResolved(input: ResolveInput): QuantityUnitsResolvedRow[] {
  const units = new Map(input.quantityUnits.map((qu) => [qu.id, qu]));
  return input.conversions.flatMap((c) => {
    if (c.product_id !== null || typeof c.from_qu_id !== "number") return [];
    const qu = units.get(c.from_qu_id);
    return qu
      ? [{ id: -1 as const, qu_id: qu.id, related_qu_id: c.to_qu_id, factor: c.factor }]
      : [];
  });
}

/** A row of `product_qu_relations` (stored values). */
export interface ProductQuRelationRow {
  readonly id: -1;
  readonly product_id: StoredValue;
  readonly qu_id: StoredValue;
}

/**
 * Port of the view `product_qu_relations` (migrations/0126.sql): which product relates to which
 * unit (stock and purchase unit, product conversions, default conversions two hops from a product
 * conversion). A compound `UNION`: deduplicated and sorted by its columns, like SQLite.
 */
export function computeProductQuRelations(input: ResolveInput): ProductQuRelationRow[] {
  const rows: [StoredValue, StoredValue][] = [];
  for (const p of input.products) rows.push([p.id, p.qu_id_stock]);
  for (const p of input.products) rows.push([p.id, p.qu_id_purchase ?? null]);
  for (const c of input.conversions) {
    if (c.product_id !== null) rows.push([c.product_id, c.to_qu_id]);
  }
  const qur = computeQuantityUnitsResolved(input);
  for (const p of input.products) {
    for (const c of input.conversions) {
      if (!sqlEquals(p.id, c.product_id)) continue;
      if (
        !sqlEquals(p.qu_id_stock, c.from_qu_id) &&
        !sqlEquals(p.qu_id_purchase ?? null, c.from_qu_id)
      ) {
        continue;
      }
      for (const r1 of qur) {
        if (!sqlEquals(c.to_qu_id, r1.qu_id)) continue;
        for (const r2 of qur) {
          if (sqlEquals(r1.related_qu_id, r2.qu_id)) rows.push([p.id, r2.qu_id]);
        }
      }
    }
  }
  const key = (v: StoredValue) => (v === null ? "\u0000" : `${typeof v}:${v}`);
  const seen = new Set<string>();
  const unique = rows.filter(([p, q]) => {
    const k = `${key(p)}|${key(q)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  unique.sort((a, b) => compareStored(a[0], b[0]) || compareStored(a[1], b[1]));
  return unique.map(([product_id, qu_id]) => ({ id: -1, product_id, qu_id }));
}
