// Owner WP: P2-11
import "server-only";

import type { RequestContext } from "@/server/contracts";
import { withTransaction } from "@/server/db/transaction";
import { stored } from "@/server/services/products";
import {
  recipesPosResolvedRaw,
  recipesResolvedRaw,
  volatileStatusInput,
} from "@/server/services/recipes/resolution";
import { addProduct } from "@/server/services/stock/bookings/add";
import {
  TRANSACTION_TYPE,
  bookingIds,
  type BookingOptions,
} from "@/server/services/stock/bookings/common";
import { DEFAULT_STOCK_ENTRY, consumeProduct } from "@/server/services/stock/bookings/consume";
import { num } from "@/server/services/stock/queries/sql";

import { RECIPE_TYPE, assertRecipeExists, looseEquals, rawRepository } from "./shared";

const n = (value: unknown): number => num(stored(value)) ?? 0;

/** PHP `empty()` of a stored value. */
const phpEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === "" || value === 0 || value === "0";

/**
 * Port of RecipesService::ConsumeRecipe (services/RecipesService.php:80-132).
 *
 * 1. In one transaction, consumes every position of the recipe (nested recipes resolved by
 *    `recipes_pos_resolved`) that is in stock and not "only check if any amount is in stock": the
 *    recipe amount, at most the stock amount, with sub-product substitution and exact amounts,
 *    all under one transaction id. Positions with `not_check_stock_fulfillment` are consumed too.
 * 2. Afterwards (a separate transaction, like legacy), when the recipe produces a product, adds
 *    `desired_servings` of it as `self-production`, priced at the recipe's costs per serving and
 *    noted with the recipe name. A meal plan shadow recipe uses the original recipe's product and
 *    the meal plan entry's servings.
 *
 * Returns the consume transaction id.
 */
export async function consumeRecipe(
  ctx: RequestContext,
  recipeId: number,
  options: BookingOptions = {},
): Promise<string> {
  await assertRecipeExists(ctx, recipeId);
  const newId = bookingIds(ctx, options);
  const bookingOptions: BookingOptions = { newId };
  const transactionId = newId();

  await withTransaction(async () => {
    const repo = rawRepository(ctx);
    const positions = (await recipesPosResolvedRaw(repo, await volatileStatusInput(ctx))).filter(
      (p) => looseEquals(p.recipe_id, recipeId),
    );
    for (const position of positions) {
      const stockAmount = n(position.stock_amount);
      if (n(position.only_check_single_unit_in_stock) !== 0 || !(stockAmount > 0)) continue;
      const recipeAmount = n(position.recipe_amount);
      const amount = stockAmount < recipeAmount ? stockAmount : recipeAmount;
      await consumeProduct(
        ctx,
        n(position.product_id),
        {
          amount,
          spoiled: false,
          transactionType: TRANSACTION_TYPE.CONSUME,
          specificStockEntryId: DEFAULT_STOCK_ENTRY,
          recipeId,
          locationId: null,
          transactionId,
          allowSubproductSubstitution: true,
          consumeExactAmount: true,
        },
        bookingOptions,
      );
    }
  });

  await produceProduct(ctx, recipeId, bookingOptions);
  return transactionId;
}

/** The "Produces product" part of ConsumeRecipe (services/RecipesService.php:111-131). */
async function produceProduct(
  ctx: RequestContext,
  recipeId: number,
  options: BookingOptions,
): Promise<void> {
  const repo = rawRepository(ctx);
  let recipe = await repo.findById("recipes", recipeId);
  let productId: unknown = recipe?.product_id;
  let amount: unknown = recipe?.desired_servings;

  if (recipe?.type === RECIPE_TYPE.MEALPLAN_SHADOW) {
    // Use "Produces product" of the original recipe (name = YYYY-MM-DD#<meal_plan.id>)
    const mealPlanId = String(recipe.name ?? "").split("#")[1];
    const entry =
      mealPlanId === undefined
        ? null
        : await repo.findOne("meal_plan", { id: n(mealPlanId) as never });
    recipe =
      entry === null ? null : await repo.findOne("recipes", { id: entry.recipe_id as never });
    productId = recipe?.product_id;
    amount = entry?.recipe_servings;
  }

  if (phpEmpty(productId)) return;

  const product = await repo.findOne("products", { id: productId as never });
  const resolved = (await recipesResolvedRaw(repo, await volatileStatusInput(ctx))).find((r) =>
    looseEquals(r.recipe_id, recipeId),
  );
  await addProduct(
    ctx,
    n(productId),
    {
      amount: n(amount),
      bestBeforeDate: null,
      transactionType: TRANSACTION_TYPE.SELF_PRODUCTION,
      purchasedDate: ctx.clock.today(),
      price: resolved?.costs_per_serving ?? null,
      locationId: null,
      shoppingLocationId: null,
      transactionId: null,
      stockLabelType: product?.default_stock_label_type ?? 0,
      addExactAmount: true,
      note: (recipe?.name ?? null) as never,
    },
    options,
  );
}
