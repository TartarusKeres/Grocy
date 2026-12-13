// Owner WP: P5-12
import "server-only";

/**
 * Server-side reads of the shopping list pages: ports of `StockController::ShoppingList`,
 * `ShoppingListEditForm` and `ShoppingListItemEditForm` (ADR-011: no userfields).
 */
import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { getFormatOptions } from "@/server/i18n";
import { quantity_unit_conversions_resolved } from "@/server/readmodels/quantity_unit_conversions_resolved";
import { shopping_lists_view } from "@/server/readmodels/shopping_lists_view";
import { uihelper_shopping_list } from "@/server/readmodels/uihelper_shopping_list";
import { getMissingProducts } from "@/server/services/stock/queries/service";

import type {
  ItemFormConversion,
  ItemFormData,
  ShoppingListItemRow,
  ShoppingListItemView,
  ShoppingListPageData,
  ShoppingListRow,
} from "../types";
import { compareNoCase, displayAmount } from "../view-model";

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
  return value === null || value === undefined || value === "" ? null : String(value);
}

function truthySetting(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function byName<T extends { name: string; id: number }>(a: T, b: T): number {
  return compareNoCase(a.name, b.name) || a.id - b.id;
}

/** Legacy page argument `new` or an id; anything else finds nothing. */
export function parseListArgument(raw: string): number | "new" | null {
  if (raw === "new") return "new";
  const n = Number(raw);
  return raw.trim() !== "" && Number.isInteger(n) ? n : null;
}

/** `?list=` of the shopping list page (default 1). */
export function parseSelectedListId(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(value);
  return value !== undefined && value.trim() !== "" && Number.isInteger(n) ? n : 1;
}

/** `shopping_lists_view` ordered by name (NOCASE). */
export async function loadShoppingLists(ctx: RequestContext): Promise<ShoppingListRow[]> {
  const rows = (await shopping_lists_view.query(ctx)) as unknown as Row[];
  return rows
    .map((r) => ({
      id: num(r.id),
      name: String(r.name ?? ""),
      description: strOrNull(r.description),
      item_count: num(r.item_count),
    }))
    .sort(byName);
}

async function loadConversions(ctx: RequestContext): Promise<ItemFormConversion[]> {
  const rows = (await quantity_unit_conversions_resolved.query(ctx)) as unknown as Row[];
  return rows.map((r) => ({
    product_id: numOrNull(r.product_id),
    from_qu_id: numOrNull(r.from_qu_id),
    to_qu_id: numOrNull(r.to_qu_id),
    to_qu_name: strOrNull(r.to_qu_name),
    to_qu_name_plural: strOrNull(r.to_qu_name_plural),
    factor: numOrNull(r.factor),
  }));
}

/** Port of `StockController::ShoppingList` (`?list=`, default 1). */
export async function loadShoppingListPage(
  ctx: RequestContext,
  selectedListId: number,
): Promise<ShoppingListPageData> {
  const [lists, rawItems, missing, conversions, products, roundUp, autoAdd, formatOptions] =
    await Promise.all([
      loadShoppingLists(ctx),
      uihelper_shopping_list.query(ctx, {
        where: { shopping_list_id: selectedListId } as never,
      }) as unknown as Promise<Row[]>,
      getMissingProducts(ctx),
      loadConversions(ctx),
      createRepository(ctx).find("products") as unknown as Promise<Row[]>,
      ctx.userSettings.get("shopping_list_round_up"),
      ctx.userSettings.get("shopping_list_auto_add_below_min_stock_amount"),
      getFormatOptions(ctx),
    ]);

  const stockQu = new Map(products.map((p) => [num(p.id), numOrNull(p.qu_id_stock)]));
  const missingIds = new Set(missing.map((m) => num((m as unknown as Row).id)));
  const round = truthySetting(roundUp);

  let totalValue = 0;
  const items: ShoppingListItemView[] = rawItems
    .map((r) => {
      const productId = numOrNull(r.product_id);
      const lastPriceTotal = numOrNull(r.last_price_total);
      totalValue += lastPriceTotal ?? 0;
      const shown = displayAmount(
        {
          product_id: productId,
          amount: num(r.amount),
          qu_id: numOrNull(r.qu_id),
          price: numOrNull(r.price),
          last_price_total: lastPriceTotal,
        },
        productId === null ? null : (stockQu.get(productId) ?? null),
        conversions,
        round,
      );
      return {
        id: num(r.id),
        product_id: productId,
        product_name: strOrNull(r.product_name),
        note: strOrNull(r.note),
        amount_stock: num(r.amount),
        amount: shown.amount,
        qu_id: numOrNull(r.qu_id),
        qu_name: strOrNull(r.qu_name),
        qu_name_plural: strOrNull(r.qu_name_plural),
        done: num(r.done),
        product_group_name: strOrNull(r.product_group_name),
        last_price_unit: numOrNull(r.last_price_unit),
        last_price_total: shown.last_price_total,
        default_shopping_location_name: strOrNull(r.default_shopping_location_name),
        product_barcodes: strOrNull(r.product_barcodes),
        below_min_stock: productId !== null && missingIds.has(productId),
      };
    })
    .sort((a, b) => compareNoCase(a.product_name, b.product_name) || a.id - b.id);

  return {
    lists,
    selectedListId,
    selectedList: lists.find((l) => l.id === selectedListId) ?? null,
    items,
    missingProductsCount: missing.length,
    totalValue,
    autoAddBelowMinStock: truthySetting(autoAdd),
    formatOptions,
  };
}

/** Port of `ShoppingListEditForm`: the list, or `null` when it does not exist. */
export async function loadShoppingList(
  ctx: RequestContext,
  id: number,
): Promise<{ id: number; name: string } | null> {
  const row = (await createRepository(ctx).findById("shopping_lists", id)) as unknown as Row | null;
  return row ? { id: num(row.id), name: String(row.name ?? "") } : null;
}

/** Port of `ShoppingListItemEditForm`; `null` when the item does not exist. */
export async function loadItemFormData(
  ctx: RequestContext,
  id: number | "new",
): Promise<ItemFormData | null> {
  const repo = createRepository(ctx);
  let item: ShoppingListItemRow | null = null;
  if (id !== "new") {
    const row = (await repo.findById("shopping_list", id)) as unknown as Row | null;
    if (!row) return null;
    item = {
      id: num(row.id),
      shopping_list_id: num(row.shopping_list_id, 1),
      product_id: numOrNull(row.product_id),
      amount: num(row.amount),
      qu_id: numOrNull(row.qu_id),
      note: strOrNull(row.note),
    };
  }
  const [lists, products, units, conversions] = await Promise.all([
    repo.find("shopping_lists") as unknown as Promise<Row[]>,
    repo.find("products", { active: 1 }) as unknown as Promise<Row[]>,
    repo.find("quantity_units", { active: 1 }) as unknown as Promise<Row[]>,
    loadConversions(ctx),
  ]);
  const barcodes = new Map<number, string[]>();
  for (const b of (await repo.find("product_barcodes")) as unknown as Row[]) {
    const pid = num(b.product_id);
    const code = strOrNull(b.barcode);
    if (code) barcodes.set(pid, [...(barcodes.get(pid) ?? []), code]);
  }
  return {
    item,
    lists: lists.map((l) => ({ id: num(l.id), name: String(l.name ?? "") })).sort(byName),
    products: products
      .map((p) => ({
        id: num(p.id),
        name: String(p.name ?? ""),
        barcodes: barcodes.get(num(p.id))?.join(",") ?? null,
        qu_id_stock: numOrNull(p.qu_id_stock),
        qu_id_purchase: numOrNull(p.qu_id_purchase),
      }))
      .sort(byName),
    quantityUnits: units
      .map((u) => ({
        id: num(u.id),
        name: String(u.name ?? ""),
        name_plural: strOrNull(u.name_plural),
      }))
      .sort(byName),
    conversions,
  };
}
