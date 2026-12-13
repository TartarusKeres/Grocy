// Owner WP: P2-08
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { addMissingProductsToShoppingList, phpBool } from "@/server/services/shopping-list";
import { getProductStockEntries } from "@/server/services/stock/queries";
import { getUserSetting } from "@/server/services/users/user-settings";

import { phpFloat, type BookingValue } from "../common";

/** A `stock_next_use` row as legacy reads it (PDO: `''` comes back as null). */
export interface StockEntry {
  id: number;
  product_id: number;
  amount: number;
  best_before_date: BookingValue;
  purchased_date: BookingValue;
  stock_id: string;
  price: BookingValue;
  open: number;
  opened_date: BookingValue;
  location_id: BookingValue;
  shopping_location_id: BookingValue;
  note: BookingValue;
}

/** `$specificStockEntryId` default: every entry. */
export const DEFAULT_STOCK_ENTRY = "default";

/**
 * Port of StockService::GetProductStockEntries plus the `$specificStockEntryId` filter
 * (FindAllObjectsInArrayByPropertyValue, loose `==` on stock_id): in default consume order.
 */
export async function stockEntries(
  ctx: RequestContext,
  productId: number,
  options: {
    locationId: BookingValue;
    excludeOpened: boolean;
    allowSubproductSubstitution: boolean;
    specificStockEntryId: string;
  },
): Promise<StockEntry[]> {
  const rows = (await getProductStockEntries(ctx, productId, {
    locationId: options.locationId === null ? null : Number(options.locationId),
    excludeOpened: options.excludeOpened,
    allowSubproductSubstitution: options.allowSubproductSubstitution,
  })) as unknown as StockEntry[];
  if (options.specificStockEntryId === DEFAULT_STOCK_ENTRY) return rows;
  return rows.filter((r) => String(r.stock_id) === String(options.specificStockEntryId));
}

/** `$this->DB->stock()->where(...)->sum('amount')` (0 when no row matches). */
export async function stockAmountSum(
  ctx: RequestContext,
  filter: { product_id: number; location_id?: number; open?: number },
): Promise<number> {
  const rows = await createRepository(ctx).find("stock", filter as never);
  return rows.reduce((total, r) => total + Number(r.amount ?? 0), 0);
}

/**
 * The QU conversion factor from the parent product's stock unit to a sub product's stock unit
 * (`cache__quantity_unit_conversions_resolved`), or null when there is none.
 */
export async function subProductFactor(
  ctx: RequestContext,
  subProductId: number,
  parentQuIdStock: unknown,
): Promise<number | null> {
  const repository = createRepository(ctx);
  const sub = await repository.findById("products", subProductId);
  const conversion = await repository.findOne("cache__quantity_unit_conversions_resolved", {
    product_id: subProductId,
    from_qu_id: parentQuIdStock as number,
    to_qu_id: sub?.qu_id_stock as number,
  } as never);
  return conversion === null ? null : Number(conversion.factor);
}

/**
 * The end of ConsumeProduct and OpenProduct: when the user setting
 * `shopping_list_auto_add_below_min_stock_amount` is on, AddMissingProductsToShoppingList(list id
 * from `shopping_list_auto_add_below_min_stock_amount_list_id`).
 */
export async function autoAddMissingProducts(ctx: RequestContext, userId: number): Promise<void> {
  const enabled = await getUserSetting(
    ctx,
    userId,
    "shopping_list_auto_add_below_min_stock_amount",
  );
  if (!phpBool(enabled)) return;
  const listId = await getUserSetting(
    ctx,
    userId,
    "shopping_list_auto_add_below_min_stock_amount_list_id",
  );
  await addMissingProductsToShoppingList(ctx, Number(listId));
}

/** A computed amount as PHP binds it into SQL (14 significant digits, see {@link phpFloat}). */
export const amountValue = (value: number): number => phpFloat(value);
