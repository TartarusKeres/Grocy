// Owner WP: P2-09
import "server-only";

import { TABLE_SCHEMA, type Repository } from "@/server/contracts";
import { computeBarcodesCommaSeparated, stored } from "@/server/services/products";
import { sqlEquals, type StoredValue } from "@/server/services/quantity-units";
import { col, mul, out, type Raw } from "@/server/services/stock/queries/sql";

/**
 * The shopping list views computed in TypeScript from raw stored values (`createRepository(ctx, {
 * raw: true })`), with SQL semantics (`''` is not NULL). Output values follow data-model.md.
 */

function copyColumns(table: "shopping_list" | "shopping_lists", row: Raw): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const column of TABLE_SCHEMA[table]) result[column.name] = out(col(row, column.name));
  return result;
}

/** All rows of `rows` whose `column` equals `value` (SQL `=`), or `[undefined]` (LEFT JOIN). */
function leftJoin(rows: readonly Raw[], column: string, value: StoredValue): (Raw | undefined)[] {
  const matches = rows.filter((r) => sqlEquals(col(r, column), value));
  return matches.length === 0 ? [undefined] : matches;
}

/** The view `shopping_lists_view`: every list with its item count (list id order). */
export async function computeShoppingListsView(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  const lists = (await repository.find("shopping_lists")) as unknown as Raw[];
  const items = (await repository.find("shopping_list")) as unknown as Raw[];
  return lists.map((sl) => ({
    ...copyColumns("shopping_lists", sl),
    item_count: items.filter((i) => sqlEquals(col(i, "shopping_list_id"), col(sl, "id"))).length,
  }));
}

/** The view `uihelper_shopping_list`: items with product, unit, group, price and barcode data. */
export async function computeUihelperShoppingList(
  repository: Repository,
): Promise<Record<string, unknown>[]> {
  const items = (await repository.find("shopping_list")) as unknown as Raw[];
  const products = (await repository.find("products")) as unknown as Raw[];
  const lastPurchased = (await repository.find(
    "cache__products_last_purchased",
  )) as unknown as Raw[];
  const locations = (await repository.find("shopping_locations")) as unknown as Raw[];
  const units = (await repository.find("quantity_units")) as unknown as Raw[];
  const groups = (await repository.find("product_groups")) as unknown as Raw[];
  const conversions = (await repository.find(
    "cache__quantity_unit_conversions_resolved",
  )) as unknown as Raw[];
  const barcodes = (await computeBarcodesCommaSeparated(repository)) as Raw[];

  const rows: Record<string, unknown>[] = [];
  for (const sl of items) {
    const productId = col(sl, "product_id");
    for (const p of leftJoin(products, "id", productId)) {
      for (const plp of leftJoin(lastPurchased, "product_id", productId)) {
        for (const st of leftJoin(locations, "id", col(p, "shopping_location_id"))) {
          for (const qu of leftJoin(units, "id", col(sl, "qu_id"))) {
            for (const pg of leftJoin(groups, "id", col(p, "product_group_id"))) {
              const quConversions = conversions.filter(
                (c) =>
                  sqlEquals(col(p, "id"), col(c, "product_id")) &&
                  sqlEquals(col(p, "qu_id_stock"), col(c, "to_qu_id")) &&
                  sqlEquals(col(sl, "qu_id"), col(c, "from_qu_id")),
              );
              const quRows = quConversions.length === 0 ? [undefined] : quConversions;
              for (const quc of quRows) {
                for (const pbcs of leftJoin(barcodes, "product_id", productId)) {
                  const price = col(plp, "price");
                  const factor = col(quc, "factor");
                  rows.push({
                    ...copyColumns("shopping_list", sl),
                    product_name: out(col(p, "name")),
                    last_price_unit: mul(price, factor === null ? 1 : factor),
                    last_price_total: mul(price, col(sl, "amount")),
                    price: out(price),
                    default_shopping_location_name: out(col(st, "name")),
                    qu_name: out(col(qu, "name")),
                    qu_name_plural: out(col(qu, "name_plural")),
                    product_group_id: out(col(pg, "id")),
                    product_group_name: out(col(pg, "name")),
                    product_barcodes: out(stored(pbcs?.barcodes)),
                  });
                }
              }
            }
          }
        }
      }
    }
  }
  return rows;
}
