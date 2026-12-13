// Owner WP: P2-03
import "server-only";

/**
 * Port of the recursive view `quantity_unit_conversions_resolved` (migrations/0232.sql) as a
 * graph search in TypeScript.
 *
 * The legacy SQL is reproduced step by step, including the SQLite evaluation details that decide
 * which of several equally long paths wins (they show in `factor` and `path`):
 *
 * - a `WITH RECURSIVE … UNION` CTE is a FIFO queue: rows are emitted in queue order, each
 *   emitted row is joined with the step table, new rows (UNION: not seen before) are queued;
 * - the step table is read through an automatic covering index on `(from_qu_id)` (products:
 *   `(product_id, from_qu_id)`), so its rows come in `to_qu_id`, then `factor` order;
 * - a plain compound `UNION` outputs its rows sorted by all columns;
 * - `GROUP BY … FIRST_VALUE(x) OVER (… ORDER BY depth)` collapses every group to its *first*
 *   row in input order before the window runs, so `ORDER BY depth` has no effect.
 *
 * `path` keeps the legacy quirk of only appending the last hop's target, so a path need not list
 * the units a factor was really computed through. Values are compared with SQL semantics: NULL
 * equals nothing and an integer never equals text (`product_id = ''` is a product of its own, as
 * `IS NOT NULL` lets it through). Proven against SQLite on the fixtures and on random graphs.
 */

/** A value as SQLite stores it (raw, `''` distinct from NULL). */
export type StoredValue = number | string | null;

/** One row of `quantity_unit_conversions` (raw stored values). */
export interface ConversionInput {
  readonly from_qu_id: StoredValue;
  readonly to_qu_id: StoredValue;
  readonly factor: StoredValue;
  readonly product_id: StoredValue;
}

/** One row of `products` (only the columns the views read). */
export interface ProductInput {
  readonly id: number;
  readonly qu_id_stock: StoredValue;
  /** Read by `product_qu_relations` only. */
  readonly qu_id_purchase?: StoredValue;
}

/** One row of `quantity_units` (only the columns the view reads). */
export interface QuantityUnitInput {
  readonly id: number;
  readonly name: StoredValue;
  readonly name_plural: StoredValue;
}

/** The tables the view reads, rows in `id` (rowid) order. */
export interface ResolveInput {
  readonly conversions: readonly ConversionInput[];
  readonly products: readonly ProductInput[];
  readonly quantityUnits: readonly QuantityUnitInput[];
}

/** One row of the view with stored values (`product_id` may be `''`). */
export interface ResolvedConversion {
  readonly id: -1;
  readonly product_id: StoredValue;
  readonly from_qu_id: StoredValue;
  readonly from_qu_name: StoredValue;
  readonly from_qu_name_plural: StoredValue;
  readonly to_qu_id: StoredValue;
  readonly to_qu_name: StoredValue;
  readonly to_qu_name_plural: StoredValue;
  readonly factor: number | null;
  readonly path: string | null;
}

// --- SQL value semantics -------------------------------------------------------------------------

/** SQL `a = b` on stored values: NULL equals nothing, numbers never equal text. */
export function sqlEquals(a: StoredValue | undefined, b: StoredValue | undefined): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  return typeof a === typeof b && a === b;
}

/** SQLite sort order: NULL, then numbers, then text (binary). */
export function compareStored(a: StoredValue, b: StoredValue): number {
  const rank = (v: StoredValue) => (v === null ? 0 : typeof v === "number" ? 1 : 2);
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 1) return (a as number) - (b as number);
  if (ra === 2) return a! < b! ? -1 : a! > b! ? 1 : 0;
  return 0;
}

function compareTuples(a: readonly StoredValue[], b: readonly StoredValue[]): number {
  for (let i = 0; i < a.length; i++) {
    const c = compareStored(a[i] ?? null, b[i] ?? null);
    if (c !== 0) return c;
  }
  return 0;
}

/** A map key that keeps SQL identity (`5` and `'5'` differ; NULL never matches anything). */
function k(v: StoredValue): string {
  return v === null ? "\u0000" : typeof v === "number" ? `n${v}` : `s${v}`;
}

/** SQLite `'…' || v`: NULL propagates. Ids are integers, so `String` renders them like SQLite. */
function text(v: StoredValue): string | null {
  return v === null ? null : String(v);
}

function concat(...parts: (string | null)[]): string | null {
  return parts.some((p) => p === null) ? null : parts.join("");
}

/** `path NOT LIKE '%/' || qu || '/%'` (NULL operands make the condition false). */
function pathLacks(path: string | null, qu: StoredValue): boolean {
  const t = text(qu);
  if (path === null || t === null) return false;
  return !path.toLowerCase().includes(`/${t.toLowerCase()}/`);
}

function multiply(a: number | null, b: StoredValue): number | null {
  if (a === null || b === null) return null;
  return a * (typeof b === "number" ? b : Number(b) || 0);
}

function toFactor(v: StoredValue): number | null {
  if (v === null) return null;
  return typeof v === "number" ? v : Number(v) || 0;
}

// --- Recursive CTE with UNION -------------------------------------------------------------------

interface ClosureRow {
  readonly depth: number;
  readonly product_id: StoredValue;
  readonly from_qu_id: StoredValue;
  readonly to_qu_id: StoredValue;
  readonly factor: number | null;
  readonly path: string | null;
}

function rowKey(r: ClosureRow): string {
  return [r.depth, k(r.product_id), k(r.from_qu_id), k(r.to_qu_id), r.factor, r.path].join("|");
}

function recursiveUnion(
  base: readonly ClosureRow[],
  step: (row: ClosureRow) => ClosureRow[],
): ClosureRow[] {
  const seen = new Set<string>();
  const queue: ClosureRow[] = [];
  const push = (r: ClosureRow) => {
    const key = rowKey(r);
    if (seen.has(key)) return;
    seen.add(key);
    queue.push(r);
  };
  base.forEach(push);
  for (let i = 0; i < queue.length; i++) step(queue[i]!).forEach(push);
  return queue;
}

/** `GROUP BY product_id, from_qu_id, to_qu_id` keeping the first row of each group. */
function firstPerGroup(rows: readonly ClosureRow[]): ClosureRow[] {
  const groups = new Map<string, ClosureRow>();
  for (const r of rows) {
    const key = `${k(r.product_id)}|${k(r.from_qu_id)}|${k(r.to_qu_id)}`;
    if (!groups.has(key)) groups.set(key, r);
  }
  return [...groups.values()].sort((a, b) =>
    compareTuples(
      [a.product_id, a.from_qu_id, a.to_qu_id],
      [b.product_id, b.from_qu_id, b.to_qu_id],
    ),
  );
}

/** Rows of a step table grouped by their join key, in automatic-covering-index order. */
function indexBy<R extends { to_qu_id: StoredValue; factor: number | null }>(
  rows: readonly R[],
  key: (r: R) => string,
): Map<string, R[]> {
  const index = new Map<string, R[]>();
  rows.forEach((r) => {
    const list = index.get(key(r));
    if (list) list.push(r);
    else index.set(key(r), [r]);
  });
  for (const list of index.values()) {
    list.sort(
      (a, b) =>
        compareStored(a.to_qu_id, b.to_qu_id) || compareStored(a.factor ?? null, b.factor ?? null),
    );
  }
  return index;
}

const NULL_KEY = "\u0000";

// --- The view -----------------------------------------------------------------------------------

/** All rows of `quantity_unit_conversions_resolved`, in the view's order. */
export function resolveConversions(input: ResolveInput): ResolvedConversion[] {
  // default_conversions / default_closure / default_closure_distinct
  const defaults = input.conversions
    .filter((c) => c.product_id === null)
    .map((c) => ({ from_qu_id: c.from_qu_id, to_qu_id: c.to_qu_id, factor: toFactor(c.factor) }));
  const defaultPairs = new Set(defaults.map((d) => `${k(d.from_qu_id)}|${k(d.to_qu_id)}`));
  const defaultsByFrom = indexBy(defaults, (d) => k(d.from_qu_id));

  const defaultClosure = recursiveUnion(
    defaults.map((d) => ({
      depth: 1,
      product_id: null,
      from_qu_id: d.from_qu_id,
      to_qu_id: d.to_qu_id,
      factor: d.factor,
      path: concat("/", text(d.from_qu_id), "/", text(d.to_qu_id), "/"),
    })),
    (c) => {
      const key = k(c.to_qu_id);
      if (key === NULL_KEY) return [];
      return (defaultsByFrom.get(key) ?? [])
        .filter(
          (s) =>
            pathLacks(c.path, s.to_qu_id) &&
            !defaultPairs.has(`${k(c.from_qu_id)}|${k(s.to_qu_id)}`),
        )
        .map((s) => ({
          depth: c.depth + 1,
          product_id: null,
          from_qu_id: c.from_qu_id,
          to_qu_id: s.to_qu_id,
          factor: multiply(c.factor, s.factor),
          path: concat(c.path, text(s.to_qu_id), "/"),
        }));
    },
  );
  const defaultDistinct = firstPerGroup(defaultClosure);

  // product_conversions (UNION: deduplicated, sorted by all columns)
  const productConversions = dedupeSorted([
    ...input.conversions
      .filter((c) => c.product_id !== null)
      .map((c) => ({
        product_id: c.product_id,
        from_qu_id: c.from_qu_id,
        to_qu_id: c.to_qu_id,
        factor: toFactor(c.factor),
      })),
    ...input.products.map((p) => ({
      product_id: p.id as StoredValue,
      from_qu_id: p.qu_id_stock,
      to_qu_id: p.qu_id_stock,
      factor: 1 as number | null,
    })),
  ]);
  const productTriples = new Set(
    productConversions.map((c) => `${k(c.product_id)}|${k(c.from_qu_id)}|${k(c.to_qu_id)}`),
  );
  const productByFrom = indexBy(productConversions, (c) => `${k(c.product_id)}|${k(c.from_qu_id)}`);

  const productClosure = recursiveUnion(
    productConversions.map((c) => ({
      depth: 1,
      ...c,
      path: concat("/", text(c.from_qu_id), "/", text(c.to_qu_id), "/"),
    })),
    (c) => {
      if (k(c.product_id) === NULL_KEY || k(c.to_qu_id) === NULL_KEY) return [];
      return (productByFrom.get(`${k(c.product_id)}|${k(c.to_qu_id)}`) ?? [])
        .filter(
          (s) =>
            pathLacks(c.path, s.to_qu_id) &&
            !productTriples.has(`${k(c.product_id)}|${k(c.from_qu_id)}|${k(s.to_qu_id)}`),
        )
        .map((s) => ({
          depth: c.depth + 1,
          product_id: c.product_id,
          from_qu_id: c.from_qu_id,
          to_qu_id: s.to_qu_id,
          factor: multiply(c.factor, s.factor),
          path: concat(c.path, text(s.to_qu_id), "/"),
        }));
    },
  );
  const productDistinct = firstPerGroup(productClosure);
  const productDistinctTriples = new Set(
    productDistinct.map((c) => `${k(c.product_id)}|${k(c.from_qu_id)}|${k(c.to_qu_id)}`),
  );

  // product_reachable (UNION) / product_reachable_distinct
  const reachable: ClosureRow[] = [...productDistinct];
  for (const cd of productDistinct) {
    if (k(cd.to_qu_id) === NULL_KEY) continue;
    for (const d of defaultDistinct) {
      if (!sqlEquals(cd.to_qu_id, d.from_qu_id) && !sqlEquals(cd.to_qu_id, d.to_qu_id)) continue;
      if (productDistinctTriples.has(`${k(cd.product_id)}|${k(d.from_qu_id)}|${k(d.to_qu_id)}`)) {
        continue;
      }
      reachable.push({
        depth: 0,
        product_id: cd.product_id,
        from_qu_id: d.from_qu_id,
        to_qu_id: d.to_qu_id,
        factor: d.factor,
        path: concat("/", text(d.from_qu_id), "/", text(d.to_qu_id), "/"),
      });
    }
  }
  const reachableDistinct = firstPerGroup(dedupeSorted(reachable.map((r) => ({ ...r, depth: 0 }))));
  const reachableTriples = new Set(
    reachableDistinct.map((c) => `${k(c.product_id)}|${k(c.from_qu_id)}|${k(c.to_qu_id)}`),
  );
  const reachableByFrom = indexBy(
    reachableDistinct,
    (c) => `${k(c.product_id)}|${k(c.from_qu_id)}`,
  );

  // closure_final
  const closure = recursiveUnion(
    reachableDistinct.map((r) => ({ ...r, depth: 1 })),
    (c) => {
      if (k(c.product_id) === NULL_KEY || k(c.to_qu_id) === NULL_KEY) return [];
      return (reachableByFrom.get(`${k(c.product_id)}|${k(c.to_qu_id)}`) ?? [])
        .filter(
          (s) =>
            pathLacks(c.path, s.to_qu_id) &&
            !reachableTriples.has(`${k(c.product_id)}|${k(c.from_qu_id)}|${k(s.to_qu_id)}`),
        )
        .map((s) => ({
          depth: c.depth + 1,
          product_id: c.product_id,
          from_qu_id: c.from_qu_id,
          to_qu_id: s.to_qu_id,
          factor: multiply(c.factor, s.factor),
          path: concat(c.path, text(s.to_qu_id), "/"),
        }));
    },
  );

  // Final SELECT: JOIN quantity_units (both ends), first row per group, view order.
  const units = new Map(input.quantityUnits.map((qu) => [k(qu.id), qu]));
  return firstPerGroup(
    closure.filter((c) => units.has(k(c.from_qu_id)) && units.has(k(c.to_qu_id))),
  ).map((c) => {
    const from = units.get(k(c.from_qu_id))!;
    const to = units.get(k(c.to_qu_id))!;
    return {
      id: -1,
      product_id: c.product_id,
      from_qu_id: c.from_qu_id,
      from_qu_name: from.name,
      from_qu_name_plural: from.name_plural,
      to_qu_id: c.to_qu_id,
      to_qu_name: to.name,
      to_qu_name_plural: to.name_plural,
      factor: c.factor,
      path: c.path,
    };
  });
}

/** Compound `UNION`: duplicates removed, rows sorted by all columns (ephemeral index). */
function dedupeSorted<
  R extends {
    product_id: StoredValue;
    from_qu_id: StoredValue;
    to_qu_id: StoredValue;
    factor: number | null;
    path?: string | null;
  },
>(rows: readonly R[]): R[] {
  const cols = (r: R): StoredValue[] =>
    r.path === undefined
      ? [r.product_id, r.from_qu_id, r.to_qu_id, r.factor]
      : [r.product_id, r.from_qu_id, r.to_qu_id, r.factor, r.path];
  const seen = new Set<string>();
  const out: R[] = [];
  for (const r of rows) {
    const key = cols(r)
      .map((v) => (typeof v === "number" ? `n${v}` : k(v)))
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out.sort((a, b) => compareTuples(cols(a), cols(b)));
}

/** Output serialisation (data-model.md): stored `''` is returned as null. */
export function emptyToNull<V>(value: V): V | null {
  return value === "" ? null : value;
}
