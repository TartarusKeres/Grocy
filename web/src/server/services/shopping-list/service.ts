// Owner WP: P2-09
import "server-only";

import { GrocyError, type RequestContext, type UserSettingValue } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { withTransaction } from "@/server/db/transaction";
import { sprintf } from "@/i18n";
import { stored } from "@/server/services/products";
import { type StoredValue } from "@/server/services/quantity-units";
import {
  getDueProducts,
  getExpiredProducts,
  getMissingProducts,
} from "@/server/services/stock/queries";
import { num, round2 } from "@/server/services/stock/queries/sql";

/**
 * Ports of the shopping list methods of `StockService` (services/StockService.php). Every write
 * runs in one transaction. Legacy quirks kept on purpose (decision `p2-09-shopping-list-quirks`):
 * the missing-products and remove-product lookups match a product on any list, not only `listId`.
 */

type Raw = Readonly<Record<string, unknown>>;

/** Legacy `\Exception` texts (services/StockService.php). */
export const SHOPPING_LIST_NOT_FOUND = "Shopping list does not exist";
export const PRODUCT_NOT_FOUND = "Product does not exist or is inactive";

/** PHP `boolval()` of a stored setting value (`""`, `"0"`, `0`, `null`, `false` are false). */
export function phpBool(value: UserSettingValue): boolean {
  if (typeof value === "string") return value !== "" && value !== "0";
  return Boolean(value);
}

function repo(ctx: RequestContext) {
  return createRepository(ctx, { raw: true });
}

/** Port of `StockService::ShoppingListExists`, throwing the legacy message. */
async function assertShoppingListExists(ctx: RequestContext, listId: number): Promise<void> {
  if ((await repo(ctx).findOne("shopping_lists", { id: listId })) === null) {
    throw new GrocyError(SHOPPING_LIST_NOT_FOUND);
  }
}

async function purchaseUnit(ctx: RequestContext, productId: StoredValue): Promise<StoredValue> {
  if (productId === null) return null;
  const product = await repo(ctx).findOne("products", { id: productId as never });
  return product ? stored(product.qu_id_purchase) : null;
}

/** Port of `StockService::AddMissingProductsToShoppingList`. */
export async function addMissingProductsToShoppingList(
  ctx: RequestContext,
  listId = 1,
): Promise<void> {
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const r = repo(ctx);
    for (const missing of await getMissingProducts(ctx)) {
      const productId = missing.id;
      const amountToAdd = round2(num(missing.amount_missing)) ?? 0;
      const existing = (await r.findOne("shopping_list", {
        product_id: productId as never,
      })) as Raw | null;
      if (existing) {
        if ((num(stored(existing.amount)) ?? 0) < amountToAdd) {
          await r.update(
            "shopping_list",
            { id: existing.id as number },
            {
              amount: amountToAdd,
              shopping_list_id: listId,
            },
          );
        }
      } else {
        await r.insert("shopping_list", {
          product_id: productId as never,
          amount: amountToAdd,
          shopping_list_id: listId,
          qu_id: (await purchaseUnit(ctx, productId)) as never,
        });
      }
    }
  });
}

/** Adds one of each product that is not on any list yet (overdue/expired variants). */
async function addOnePerProduct(
  ctx: RequestContext,
  listId: number,
  productIds: readonly number[],
): Promise<void> {
  const r = repo(ctx);
  for (const productId of productIds) {
    if ((await r.findOne("shopping_list", { product_id: productId })) !== null) continue;
    await r.insert("shopping_list", {
      product_id: productId,
      amount: 1,
      shopping_list_id: listId,
      qu_id: (await purchaseUnit(ctx, productId)) as never,
    });
  }
}

/** Port of `StockService::AddOverdueProductsToShoppingList` (legacy `GetDueProducts(-1)`). */
export async function addOverdueProductsToShoppingList(
  ctx: RequestContext,
  listId = 1,
): Promise<void> {
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const due = await getDueProducts(ctx, -1);
    await addOnePerProduct(
      ctx,
      listId,
      due.map((p) => p.product_id),
    );
  });
}

/** Port of `StockService::AddExpiredProductsToShoppingList`. */
export async function addExpiredProductsToShoppingList(
  ctx: RequestContext,
  listId = 1,
): Promise<void> {
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const expired = await getExpiredProducts(ctx);
    await addOnePerProduct(
      ctx,
      listId,
      expired.map((p) => p.product_id),
    );
  });
}

export interface AddProductInput {
  readonly productId: number;
  readonly amount?: number;
  /** `-1` (default): the product's purchase unit. */
  readonly quId?: StoredValue;
  readonly note?: string | null;
  readonly listId?: number;
}

/** Port of `StockService::AddProductToShoppingList`. */
export async function addProductToShoppingList(
  ctx: RequestContext,
  input: AddProductInput,
): Promise<void> {
  const { productId, amount = 1, note = null, listId = 1 } = input;
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const r = repo(ctx);
    if ((await r.count("products", { id: productId, active: 1 })) === 0) {
      throw new GrocyError(PRODUCT_NOT_FOUND);
    }
    let quId: StoredValue = input.quId ?? -1;
    if (quId === -1 || quId === "-1") quId = await purchaseUnit(ctx, productId);

    const existing = (await r.findOne("shopping_list", {
      product_id: productId,
      shopping_list_id: listId,
    })) as Raw | null;
    if (existing) {
      await r.update(
        "shopping_list",
        { id: existing.id as number },
        {
          amount: (num(stored(existing.amount)) ?? 0) + amount,
          shopping_list_id: listId,
          note,
        },
      );
    } else {
      await r.insert("shopping_list", {
        product_id: productId,
        amount,
        qu_id: quId as never,
        shopping_list_id: listId,
        note,
      });
    }
  });
}

/**
 * The smallest amount kept on the list for `decimals` places (legacy
 * `floatval('0.' . str_repeat('0', $decimals - ($decimals <= 0 ? 0 : 1)) . '1')`).
 */
export function minimumAmount(decimals: number): number {
  const zeros = Math.max(0, decimals <= 0 ? decimals : decimals - 1);
  return Number(`0.${"0".repeat(zeros)}1`);
}

/** Port of `StockService::RemoveProductFromShoppingList`. */
export async function removeProductFromShoppingList(
  ctx: RequestContext,
  productId: number,
  amount = 1,
  listId = 1,
): Promise<void> {
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const r = repo(ctx);
    // Legacy matches the product on any list (`where('product_id = :1', $productId)`).
    const row = (await r.findOne("shopping_list", { product_id: productId })) as Raw | null;
    if (!row) return;
    const decimals = Number(await ctx.userSettings.get("stock_decimal_places_amounts"));
    const newAmount = (num(stored(row.amount)) ?? 0) - amount;
    if (newAmount < minimumAmount(Number.isFinite(decimals) ? Math.trunc(decimals) : 0)) {
      await r.delete("shopping_list", { id: row.id as number });
    } else {
      await r.update("shopping_list", { id: row.id as number }, { amount: newAmount });
    }
  });
}

/** Port of `StockService::ClearShoppingList`. */
export async function clearShoppingList(
  ctx: RequestContext,
  listId = 1,
  doneOnly = false,
): Promise<void> {
  await withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    // IFNULL(done, 0) = 1
    await repo(ctx).delete(
      "shopping_list",
      doneOnly ? { shopping_list_id: listId, done: 1 } : { shopping_list_id: listId },
    );
  });
}

/** Port of `StockService::CopyShoppingList`: resolves to the new list's id. */
export async function copyShoppingList(ctx: RequestContext, listId: number): Promise<number> {
  return withTransaction(async () => {
    await assertShoppingListExists(ctx, listId);
    const r = repo(ctx);
    const list = (await r.findOne("shopping_lists", { id: listId })) as unknown as Raw;
    const newId = await r.insert("shopping_lists", {
      name: sprintf("Copy of %s", String(stored(list.name) ?? "")),
      description: stored(list.description) as never,
    });
    const items = (await r.find("shopping_list", { shopping_list_id: listId })) as unknown as Raw[];
    for (const item of items) {
      await r.insert("shopping_list", {
        shopping_list_id: newId,
        product_id: stored(item.product_id) as never,
        note: stored(item.note) as never,
        amount: stored(item.amount) as never,
        done: stored(item.done) as never,
        qu_id: stored(item.qu_id) as never,
      });
    }
    return newId;
  });
}
