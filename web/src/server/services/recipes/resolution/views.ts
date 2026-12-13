// Owner WP: P2-10
import "server-only";

import type { Repository } from "@/server/contracts";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { sqlNotEquals } from "@/server/services/products";
import {
  StockData,
  computeProductsCurrentSubstitutions,
  computeProductsVolatileStatus,
  stockCurrentRaw,
  type VolatileStatusInput,
} from "@/server/services/stock/queries";
import { productsCurrentPriceRaw } from "@/server/services/stock/history";
import {
  col,
  div,
  groupKey,
  ifNull,
  is,
  min,
  mul,
  num,
  out,
  round2,
  sum,
  type Raw,
} from "@/server/services/stock/queries/sql";

/**
 * The recipe resolution views (`recipes_nestings_resolved`, `recipes_pos_resolved`,
 * `recipes_missing_product_counts`, `recipes_resolved`) computed in TypeScript from raw stored
 * values with SQLite semantics (`''` is not NULL). `*Raw` functions keep stored values; the
 * `compute*` functions return output rows (data-model.md: `''` → `null`, legacy column order).
 *
 * Row order follows the legacy query plan (it decides the order of `GROUP_CONCAT` in
 * `recipes_resolved.product_names_comma_separated`): ingredients by `recipes_pos.id`, then the
 * nesting rows that include their recipe in `recipes_nestings_resolved` order; the
 * `not_check_stock_fulfillment = 1` ingredients come after all others (`UNION ALL`).
 */

type Row = Record<string, StoredValue>;

function data(source: Repository | StockData): StockData {
  return source instanceof StockData ? source : new StockData(source);
}

/** Rows grouped by the stored value of `column` (SQL equality: `5` and `'5'` differ). */
function indexBy<R>(rows: readonly R[], key: (row: R) => StoredValue): (v: StoredValue) => R[] {
  const map = new Map<string, R[]>();
  for (const r of rows) {
    const k = key(r);
    if (k === null) continue;
    const g = groupKey([k]);
    let list = map.get(g);
    if (!list) map.set(g, (list = []));
    list.push(r);
  }
  return (v) => (v === null ? [] : (map.get(groupKey([v])) ?? []));
}

/** Rows sorted by `id` (rowid order of a table scan). */
function byRowid(rows: readonly Raw[]): Raw[] {
  return [...rows].sort((a, b) => compareStored(col(a, "id"), col(b, "id")));
}

/** A LEFT JOIN's matches: one `undefined` (all columns NULL) when nothing matches. */
function left<R>(rows: readonly R[]): readonly (R | undefined)[] {
  return rows.length === 0 ? [undefined] : rows;
}

function output<R extends Row>(rows: readonly R[]): R[] {
  return rows.map((r) => {
    const o: Row = {};
    for (const [k, v] of Object.entries(r)) o[k] = out(v);
    return o as R;
  });
}

// --- recipes_nestings_resolved ---------------------------------------------------------------------

/** One row of `recipes_nestings_resolved` (stored values; the dummy `id` is always 1). */
export interface NestingResolved {
  recipe_id: StoredValue;
  includes_recipe_id: StoredValue;
  includes_servings: StoredValue;
  level: number;
  id: 1;
}

/**
 * `recipes_nestings_resolved`: the recursive CTE `r1`, evaluated like SQLite (a FIFO queue seeded
 * with every recipe in id order; each step joins one queued row with the nestings that include
 * its recipe, in rowid order).
 *
 * Legacy recurses forever on a cycle (the nesting triggers prevent one, except the self-nesting
 * quirk on an empty table). Here a row deeper than the number of nestings can only come from a
 * cycle and is not expanded further (decision `p2-10-recipe-resolution`).
 */
export async function recipesNestingsResolvedRaw(
  source: Repository | StockData,
): Promise<NestingResolved[]> {
  const d = data(source);
  const recipes = byRowid(await d.table("recipes"));
  const nestings = byRowid(await d.table("recipes_nestings"));
  const including = indexBy(nestings, (n) => col(n, "includes_recipe_id"));
  const maxLevel = nestings.length;

  const queue: NestingResolved[] = recipes.map((r) => ({
    recipe_id: col(r, "id"),
    includes_recipe_id: col(r, "id"),
    includes_servings: 1,
    level: 0,
    id: 1,
  }));
  for (let i = 0; i < queue.length; i++) {
    const r1 = queue[i]!;
    if (r1.level >= maxLevel) continue;
    for (const rn of including(r1.recipe_id)) {
      queue.push({
        recipe_id: col(rn, "recipe_id"),
        includes_recipe_id: r1.includes_recipe_id,
        includes_servings: mul(col(rn, "servings"), r1.includes_servings),
        level: r1.level + 1,
        id: 1,
      });
    }
  }
  return queue;
}

/** The view `recipes_nestings_resolved`. */
export async function computeRecipesNestingsResolved(
  source: Repository | StockData,
): Promise<Row[]> {
  return output((await recipesNestingsResolvedRaw(source)) as unknown as Row[]);
}

/**
 * Whether `recipes_nestings_resolved` has a row with `recipe_id = includesRecipeId` and
 * `includes_recipe_id = recipeId` (the condition of `prevent_infinite_nested_recipes_*`).
 */
export async function nestingWouldRecurse(
  repository: Repository,
  recipeId: StoredValue,
  includesRecipeId: StoredValue,
): Promise<boolean> {
  const rows = await recipesNestingsResolvedRaw(repository);
  return rows.some(
    (r) => sqlEquals(recipeId, r.includes_recipe_id) && sqlEquals(includesRecipeId, r.recipe_id),
  );
}

// --- recipes_pos_resolved --------------------------------------------------------------------------

export const RECIPES_POS_RESOLVED_COLUMNS = [
  "recipe_id",
  "recipe_pos_id",
  "product_id",
  "recipe_amount",
  "stock_amount",
  "need_fulfilled",
  "missing_amount",
  "amount_on_shopping_list",
  "need_fulfilled_with_shopping_list",
  "qu_id",
  "costs",
  "is_nested_recipe_pos",
  "ingredient_group",
  "product_group",
  "id",
  "recipe_type",
  "child_recipe_id",
  "note",
  "recipe_variable_amount",
  "only_check_single_unit_in_stock",
  "calories",
  "product_active",
  "due_score",
  "product_id_effective",
  "product_name",
] as const;

/** One row of `recipes_pos_resolved`, stored values. */
export type RecipePosResolved = Record<(typeof RECIPES_POS_RESOLVED_COLUMNS)[number], StoredValue>;

/** SQL `CEIL(x)`. */
function ceil(value: StoredValue): number | null {
  const n = num(value);
  return n === null ? null : Math.ceil(n);
}

/** SQL `a - b`. */
function sub(a: StoredValue, b: StoredValue): number | null {
  const x = num(a);
  const y = num(b);
  return x === null || y === null ? null : x - y;
}

/** SQL `a + b`. */
function add(a: StoredValue, b: StoredValue): number | null {
  const x = num(a);
  const y = num(b);
  return x === null || y === null ? null : x + y;
}

/** SQL `a >= b` (NULL is false; numbers sort before text). */
function ge(a: StoredValue, b: StoredValue): boolean {
  return a !== null && b !== null && compareStored(a, b) >= 0;
}

/** SQL `a < b`. */
function lt(a: StoredValue, b: StoredValue): boolean {
  return a !== null && b !== null && compareStored(a, b) < 0;
}

const DUE_SCORES: Record<string, number> = { ok: 0, due_soon: 1, overdue: 10, expired: 20 };

const CACHE = "cache__quantity_unit_conversions_resolved";

/** `recipes_pos_resolved`, stored values. `input` feeds `products_volatile_status`. */
export async function recipesPosResolvedRaw(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<RecipePosResolved[]> {
  const d = data(source);
  const recipesPos = byRowid(await d.table("recipes_pos"));
  const recipe = indexBy(await d.table("recipes"), (r) => col(r, "id"));
  const product = indexBy(await d.table("products"), (p) => col(p, "id"));
  const productGroup = indexBy(await d.table("product_groups"), (g) => col(g, "id"));
  const nestings = indexBy(await recipesNestingsResolvedRaw(d), (n) => n.includes_recipe_id);
  const volatile = indexBy(await computeProductsVolatileStatus(d, input), (v) => v.product_id!);
  const stockCurrent = indexBy(await stockCurrentRaw(d), (s) => s.product_id);
  const substitutions = indexBy(
    await computeProductsCurrentSubstitutions(d),
    (s) => s.parent_product_id!,
  );
  const currentPrice = indexBy(await productsCurrentPriceRaw(d), (p) => p.product_id!);

  // (SELECT product_id, SUM(amount) AS amount FROM shopping_list GROUP BY product_id)
  const shoppingList = new Map<string, Raw[]>();
  for (const s of await d.table("shopping_list")) {
    const k = groupKey([col(s, "product_id")]);
    shoppingList.set(k, [...(shoppingList.get(k) ?? []), s]);
  }
  const onShoppingList = (productId: StoredValue): StoredValue[] => {
    const rows = productId === null ? undefined : shoppingList.get(groupKey([productId]));
    return rows ? [sum(rows.map((s) => col(s, "amount")))] : [];
  };

  const cacheIndex = new Map<string, Raw[]>();
  for (const c of await d.table(CACHE)) {
    const k = groupKey([col(c, "product_id"), col(c, "from_qu_id"), col(c, "to_qu_id")]);
    cacheIndex.set(k, [...(cacheIndex.get(k) ?? []), c]);
  }
  const conversion = (productId: StoredValue, from: StoredValue, to: StoredValue): Raw[] =>
    productId === null || from === null || to === null
      ? []
      : (cacheIndex.get(groupKey([productId, from, to])) ?? []);

  const checked: RecipePosResolved[] = [];
  const unchecked: RecipePosResolved[] = [];
  for (const rp of recipesPos) {
    const checkStock = is(col(rp, "not_check_stock_fulfillment"), 0);
    if (!checkStock && !is(col(rp, "not_check_stock_fulfillment"), 1)) continue;
    const target = checkStock ? checked : unchecked;
    const productId = col(rp, "product_id");
    for (const p of product(productId)) {
      for (const rnrr of recipe(col(rp, "recipe_id"))) {
        for (const rnr of nestings(col(rp, "recipe_id"))) {
          for (const r of recipe(rnr.recipe_id)) {
            for (const pvs of volatile(productId)) {
              for (const pg of left(productGroup(col(p, "product_group_id")))) {
                for (const sl of left(onShoppingList(productId))) {
                  for (const sc of left(stockCurrent(productId))) {
                    for (const pcs of left(substitutions(productId))) {
                      const effectiveId = ifNull(pcs?.product_id_effective ?? null, productId);
                      for (const pcp of left(currentPrice(effectiveId))) {
                        for (const pEffective of left(product(effectiveId))) {
                          const substituted = sqlNotEquals(productId, col(pEffective, "id"));
                          const fromQu = substituted ? col(p, "qu_id_stock") : col(rp, "qu_id");
                          const toQu = ifNull(
                            col(pEffective, "qu_id_stock"),
                            col(p, "qu_id_stock"),
                          );
                          for (const qucr of left(conversion(effectiveId, fromQu, toQu))) {
                            target.push(
                              resolvePosition({
                                rp,
                                p,
                                r,
                                rnr,
                                rnrr,
                                dueStatus: pvs.current_due_status ?? null,
                                productGroup: col(pg, "name"),
                                shoppingListAmount: sl ?? null,
                                stockAmount: sc?.amount_aggregated ?? null,
                                effectiveId,
                                price: pcp?.price ?? null,
                                pEffective,
                                substituted,
                                factor: col(qucr, "factor"),
                                checkStock,
                              }),
                            );
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  return [...checked, ...unchecked];
}

interface PositionInput {
  rp: Raw;
  p: Raw;
  r: Raw;
  rnr: NestingResolved;
  rnrr: Raw;
  dueStatus: StoredValue;
  productGroup: StoredValue;
  shoppingListAmount: StoredValue;
  stockAmount: StoredValue;
  effectiveId: StoredValue;
  price: StoredValue;
  pEffective: Raw | undefined;
  substituted: boolean;
  factor: StoredValue;
  checkStock: boolean;
}

/** The SELECT list of `recipes_pos_resolved` for one joined row (both UNION ALL parts). */
function resolvePosition(x: PositionInput): RecipePosResolved {
  const { rp, p, r, rnr, rnrr } = x;
  const amount = col(rp, "amount");
  const onlyCheckSingleUnit = is(col(rp, "only_check_single_unit_in_stock"), 1);
  const roundUp = is(col(rp, "round_up"), 1);
  const topLevel = sqlEquals(rnr.recipe_id, rnr.includes_recipe_id);
  const nested = sqlNotEquals(rnr.recipe_id, rnr.includes_recipe_id);

  // Resolved amount: rp.amount * (desired / base) [* (includes_servings / nested base)]
  const servingsRatio = div(
    mul(col(r, "desired_servings"), 1.0),
    mul(col(r, "base_servings"), 1.0),
  );
  const scaled = mul(amount, servingsRatio);
  const resolved = topLevel
    ? scaled
    : mul(scaled, div(mul(rnr.includes_servings, 1.0), mul(col(rnrr, "base_servings"), 1.0)));
  const recipeAmount = roundUp ? ceil(resolved) : resolved;
  const needed = onlyCheckSingleUnit ? 0.00000001 : recipeAmount;

  const stockAmount = ifNull(x.stockAmount, 0);
  const onShoppingList = ifNull(x.shoppingListAmount, 0);
  const factor = ifNull(x.factor, 1.0);
  const nestingFactor = div(
    mul(rnr.includes_servings, 1.0),
    nested ? mul(col(rnrr, "base_servings"), 1.0) : 1,
  );
  const substitutionFactor = x.substituted ? factor : 1.0;
  const singleUnitFactor = onlyCheckSingleUnit ? factor : 1;

  let needFulfilled: number;
  let missingAmount: number | null;
  let needFulfilledWithShoppingList: number;
  if (x.checkStock) {
    needFulfilled = ge(stockAmount, needed) ? 1 : 0;
    const shortfall = sub(stockAmount, recipeAmount);
    missingAmount = lt(sub(stockAmount, needed), 0)
      ? shortfall === null
        ? null
        : Math.abs(shortfall)
      : 0;
    const available = add(
      stockAmount,
      is(col(r, "not_check_shoppinglist"), 1) ? 0 : onShoppingList,
    );
    needFulfilledWithShoppingList = ge(round2(available), round2(num(needed))) ? 1 : 0;
  } else {
    needFulfilled = 1;
    missingAmount = 0;
    needFulfilledWithShoppingList = 1;
  }

  // (r.desired_servings*1.0 / r.base_servings*1.0) * … * rp.price_factor * …
  const costs = mul(
    mul(
      mul(
        mul(
          mul(
            mul(
              mul(div(mul(col(r, "desired_servings"), 1.0), col(r, "base_servings")), 1.0),
              singleUnitFactor,
            ),
            nestingFactor,
          ),
          amount,
        ),
        ifNull(x.price, 0),
      ),
      col(rp, "price_factor"),
    ),
    substitutionFactor,
  );
  // rp.amount * … / r.base_servings*1.0 * (…) * IFNULL(p_effective.calories, 0) * …
  const calories = mul(
    mul(
      mul(mul(div(mul(amount, singleUnitFactor), col(r, "base_servings")), 1.0), nestingFactor),
      ifNull(col(x.pEffective, "calories"), 0),
    ),
    substitutionFactor,
  );

  const dueStatus = x.dueStatus;
  return {
    recipe_id: col(r, "id"),
    recipe_pos_id: col(rp, "id"),
    product_id: col(rp, "product_id"),
    recipe_amount: recipeAmount,
    stock_amount: stockAmount,
    need_fulfilled: needFulfilled,
    missing_amount: missingAmount,
    amount_on_shopping_list: onShoppingList,
    need_fulfilled_with_shopping_list: needFulfilledWithShoppingList,
    qu_id: col(rp, "qu_id"),
    costs,
    is_nested_recipe_pos: topLevel ? 0 : 1,
    ingredient_group: col(rp, "ingredient_group"),
    product_group: x.productGroup,
    id: col(rp, "id"),
    recipe_type: col(r, "type"),
    child_recipe_id: rnr.includes_recipe_id,
    note: col(rp, "note"),
    recipe_variable_amount: col(rp, "variable_amount"),
    only_check_single_unit_in_stock: col(rp, "only_check_single_unit_in_stock"),
    calories,
    product_active: col(p, "active"),
    due_score:
      typeof dueStatus === "string" && Object.hasOwn(DUE_SCORES, dueStatus)
        ? DUE_SCORES[dueStatus]!
        : null,
    product_id_effective: x.effectiveId,
    product_name: col(p, "name"),
  };
}

/** The view `recipes_pos_resolved`. */
export async function computeRecipesPosResolved(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<Row[]> {
  return output(await recipesPosResolvedRaw(source, input));
}

// --- recipes_missing_product_counts ----------------------------------------------------------------

function missingProductCounts(positions: readonly RecipePosResolved[]): Row[] {
  const groups = new Map<string, Row>();
  for (const rpr of positions) {
    if (!is(rpr.need_fulfilled, 0)) continue;
    const k = groupKey([rpr.recipe_id]);
    const g = groups.get(k);
    if (g) g.missing_products_count = (g.missing_products_count as number) + 1;
    else groups.set(k, { recipe_id: rpr.recipe_id, missing_products_count: 1 });
  }
  return [...groups.values()].sort((a, b) =>
    compareStored(a.recipe_id ?? null, b.recipe_id ?? null),
  );
}

/** The view `recipes_missing_product_counts`. */
export async function computeRecipesMissingProductCounts(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<Row[]> {
  return output(missingProductCounts(await recipesPosResolvedRaw(source, input)));
}

// --- recipes_resolved ------------------------------------------------------------------------------

/**
 * Legacy reads `recipes_pos_resolved` through an automatic covering index on `recipe_id` plus the
 * columns `recipes_resolved` uses, in view column order; ties keep the materialization order.
 * That decides the order of `GROUP_CONCAT(product_name)` (decision `p2-10-recipe-resolution`).
 */
const AUTOMATIC_INDEX_COLUMNS = [
  "need_fulfilled",
  "need_fulfilled_with_shopping_list",
  "costs",
  "calories",
  "due_score",
  "product_name",
] as const;

function sortLikeAutomaticIndex(rows: readonly RecipePosResolved[]): RecipePosResolved[] {
  return [...rows].sort((a, b) => {
    for (const c of AUTOMATIC_INDEX_COLUMNS) {
      const d = compareStored(a[c], b[c]);
      if (d !== 0) return d;
    }
    return 0;
  });
}

/** `recipes_resolved`, stored values (one row per recipe, id order). */
export async function recipesResolvedRaw(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<Row[]> {
  const d = data(source);
  const positions = await recipesPosResolvedRaw(d, input);
  const positionsOf = indexBy(positions, (p) => p.recipe_id);
  const missingOf = indexBy(missingProductCounts(positions), (m) => m.recipe_id ?? null);

  const rows: Row[] = [];
  for (const r of byRowid(await d.table("recipes"))) {
    const id = col(r, "id");
    const rprs = left(sortLikeAutomaticIndex(positionsOf(id)));
    const values = (c: keyof RecipePosResolved) => rprs.map((rpr) => rpr?.[c] ?? null);
    const costs = sum(values("costs"));
    const desired = col(r, "desired_servings");
    const names = values("product_name").filter((n) => n !== null);
    rows.push({
      id: 1,
      recipe_id: id,
      need_fulfilled: ifNull(min(values("need_fulfilled")), 1),
      need_fulfilled_with_shopping_list: ifNull(
        min(values("need_fulfilled_with_shopping_list")),
        1,
      ),
      missing_products_count: ifNull(missingOf(id)[0]?.missing_products_count ?? null, 0),
      costs: ifNull(costs, 0),
      costs_per_serving: ifNull(div(costs, sqlEquals(ifNull(desired, 0), 0) ? 1 : desired), 0),
      calories: ifNull(sum(values("calories")), 0),
      due_score: ifNull(sum(values("due_score")), 0),
      product_names_comma_separated: names.length === 0 ? null : names.map(String).join(","),
      prices_incomplete: sqlEquals(min(values("costs").map((c) => ifNull(c, 0))), 0) ? 1 : 0,
    });
  }
  return rows;
}

/** The view `recipes_resolved`. */
export async function computeRecipesResolved(
  source: Repository | StockData,
  input: VolatileStatusInput,
): Promise<Row[]> {
  return output(await recipesResolvedRaw(source, input));
}
