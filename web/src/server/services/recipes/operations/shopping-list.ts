// Owner WP: P2-11
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { withTransaction } from "@/server/db/transaction";
import { stored } from "@/server/services/products";
import type { StoredValue } from "@/server/services/quantity-units";
import { recipesPosResolvedRaw, volatileStatusInput } from "@/server/services/recipes/resolution";
import { num, round2 } from "@/server/services/stock/queries/sql";

import { looseEquals, rawRepository } from "./shared";

const n = (value: unknown): number => num(stored(value)) ?? 0;

/**
 * Port of RecipesService::AddNotFulfilledProductsToShoppingList (services/RecipesService.php:14-78):
 * for every position of the recipe (nested ones included) whose product is not excluded, adds the
 * missing amount (minus what is already on a shopping list, unless the recipe has
 * `not_check_shoppinglist`) in the product's purchase unit. An existing item of the product on ANY
 * list gets the amount added; otherwise a new item goes to list 1. Legacy quirks kept (decision
 * `p2-11-recipe-operations`): "only check if any amount is in stock" positions with a conversion
 * multiply the amount by the conversion factor but keep the purchase unit; without one they use
 * the unrounded missing amount in the position's unit. An unknown recipe is a no-op.
 */
export async function addNotFulfilledProductsToShoppingList(
  ctx: RequestContext,
  recipeId: number,
  excludedProductIds: readonly unknown[] | null = null,
): Promise<void> {
  await withTransaction(async () => {
    const repo = rawRepository(ctx);
    const recipe = await repo.findById("recipes", recipeId);
    const positions = await recipesPosResolvedRaw(repo, await volatileStatusInput(ctx));
    const excluded = excludedProductIds ?? [];

    for (const position of positions) {
      if (!looseEquals(position.recipe_id, recipeId)) continue;
      if (excluded.some((id) => looseEquals(position.product_id, id))) continue;

      const product = await repo.findOne("products", { id: position.product_id as never });
      let toOrderAmount =
        round2(n(position.missing_amount) - n(position.amount_on_shopping_list)) ?? 0;
      let quId: StoredValue = stored(product?.qu_id_purchase);

      if (n(recipe?.not_check_shoppinglist) === 1) {
        toOrderAmount = round2(n(position.missing_amount)) ?? 0;
      }

      // "Only check if any amount is in stock": any unit can be used, convert it (if possible)
      if (n(position.only_check_single_unit_in_stock) === 1) {
        const conversion = await repo.findOne("cache__quantity_unit_conversions_resolved", {
          product_id: position.product_id as never,
          from_qu_id: position.qu_id as never,
          to_qu_id: stored(product?.qu_id_stock) as never,
        });
        if (conversion !== null && position.qu_id !== null && product?.qu_id_stock !== null) {
          toOrderAmount = toOrderAmount * n(conversion.factor);
        } else {
          // No conversion exists => take the amount/unit as is
          quId = position.qu_id;
          toOrderAmount = n(position.missing_amount);
        }
      }

      if (toOrderAmount > 0) {
        const existing = await repo.findOne("shopping_list", {
          product_id: position.product_id as never,
        });
        if (existing) {
          await repo.update(
            "shopping_list",
            { id: existing.id },
            { amount: n(existing.amount) + toOrderAmount },
          );
        } else {
          await repo.insert("shopping_list", {
            product_id: position.product_id as never,
            amount: toOrderAmount,
            qu_id: quId as never,
          });
        }
      }
    }
  });
}
