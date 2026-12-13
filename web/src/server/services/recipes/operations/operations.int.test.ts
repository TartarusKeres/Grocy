// Owner WP: P2-11
// Expected values were checked against the live legacy app (`mp oracle up edge`, 2026-12-13).
import { beforeEach, describe, expect, it } from "vitest";

import { NotFoundError, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { sequentialIds } from "@/server/services/stock/bookings/common";

import { expectTriggerParity, setupFixtureDatabase } from "../../../../../tests/helpers";
import {
  addNotFulfilledProductsToShoppingList,
  consumeRecipe,
  copyRecipe,
  getRecipeFulfillment,
  getRecipesFulfillment,
} from "./index";

const fx = setupFixtureDatabase("edge");
const repo = (ctx: RequestContext) => createRepository(ctx, { raw: true });

/** stock_log rows written after the fixture (ids > 52), legacy-relevant columns. */
async function newLog(ctx: RequestContext) {
  const rows = await repo(ctx).find("stock_log", { id: { $gt: 52 } });
  return rows.map((r) => ({
    product_id: r.product_id,
    amount: r.amount,
    transaction_type: r.transaction_type,
    recipe_id: r.recipe_id,
    stock_id: r.stock_id,
    price: r.price,
    note: r.note,
    best_before_date: r.best_before_date,
    purchased_date: r.purchased_date,
    location_id: r.location_id,
    transaction_id: r.transaction_id,
  }));
}

/** The shopping list as `[id, product_id, amount, qu_id, shopping_list_id]`. */
async function shoppingList(ctx: RequestContext) {
  const rows = await repo(ctx).find("shopping_list");
  return rows.map((r) => [r.id, r.product_id, r.amount, r.qu_id, r.shopping_list_id]);
}

const FIXTURE_LIST = [
  [1, 2, 300, 4, 1],
  [2, 15, 1, 2, 1],
  [3, 17, 6, 3, 1],
  [4, 20, 1, 4, 1],
  [5, 1, 2, 7, 1],
  [6, 8, 2, 5, 1],
  [7, null, 1, null, 1],
  [8, 12, 1, 2, 1],
  [9, 10, 2, 9, 2],
  [10, 17, 12, 8, 2],
  [11, null, 8, null, 3],
];
const withItem = (id: number, item: unknown[]) =>
  FIXTURE_LIST.map((row) => (row[0] === id ? item : row));

describe("consumeRecipe (edge)", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("consumes in-stock positions (at most the stock amount) and produces the recipe's product", async () => {
    const ctx = fx.context();
    await repo(ctx).update("recipes", { id: 1 }, { product_id: 18 });
    const tx = await consumeRecipe(ctx, 1, { newId: sequentialIds() });

    const log = await newLog(ctx);
    const consume = { transaction_type: "consume", recipe_id: 1, note: null, transaction_id: tx };
    expect(log).toEqual([
      // Tomatoes: recipe 4, stock 3 => 3, from two entries
      {
        ...consume,
        product_id: 15,
        amount: -1,
        stock_id: "6968d6c009fde",
        price: 0.45,
        best_before_date: "2026-01-20",
        purchased_date: "2026-01-15",
        location_id: 2,
      },
      {
        ...consume,
        product_id: 15,
        amount: -2,
        stock_id: "6968d6c008fcc",
        price: null,
        best_before_date: "2026-01-21",
        purchased_date: "2026-01-15",
        location_id: 2,
      },
      {
        ...consume,
        product_id: 16,
        amount: -5,
        stock_id: "6968d6c0090df",
        price: 0.002,
        best_before_date: "2999-12-31",
        purchased_date: "2026-01-15",
        location_id: 4,
      },
      {
        product_id: 18,
        amount: 2,
        transaction_type: "self-production",
        recipe_id: null,
        stock_id: expect.any(String) as string,
        price: 0.905,
        note: "Tomato base",
        best_before_date: "2026-01-18",
        purchased_date: "2026-01-15",
        location_id: 3,
        transaction_id: expect.not.stringMatching(tx) as string,
      },
    ]);
  });

  it("a meal plan shadow recipe produces the original recipe's product, meal plan servings, costs after consuming", async () => {
    const ctx = fx.context();
    await repo(ctx).update("recipes", { id: 5 }, { product_id: 18 });
    await consumeRecipe(ctx, -5, { newId: sequentialIds() });

    const log = await newLog(ctx);
    expect(
      log.map((r) => [r.product_id, r.amount, r.transaction_type, r.recipe_id, r.stock_id]),
    ).toEqual([
      [13, -2, "consume", -5, "6968d6c008c93"],
      [12, -2, "consume", -5, "6968d6c008b7f"],
      [18, 1, "self-production", null, expect.any(String)],
    ]);
    expect(log[2]).toMatchObject({ price: 0.94, note: "Eggs on toast", location_id: 3 });
  });

  it("rolls back every consumption when one position fails (legacy error message)", async () => {
    const ctx = fx.context();
    await expect(consumeRecipe(ctx, 3)).rejects.toThrow(
      "Amount to be consumed cannot be > current unopened stock amount (if supplied, at the desired location)",
    );
    expect(await newLog(ctx)).toEqual([]);
  });

  it("an unknown recipe throws", async () => {
    await expect(consumeRecipe(fx.context(), 99)).rejects.toThrow(
      new NotFoundError("Recipe does not exist"),
    );
  });
});

describe("addNotFulfilledProductsToShoppingList (edge)", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("adds missing minus already listed amounts to the existing item (nested positions included)", async () => {
    const ctx = fx.context();
    await addNotFulfilledProductsToShoppingList(ctx, 3);
    expect(await shoppingList(ctx)).toEqual(withItem(2, [2, 15, 13, 2, 1]));
  });

  it("skips excluded products", async () => {
    const ctx = fx.context();
    await addNotFulfilledProductsToShoppingList(ctx, 3, ["15"]);
    expect(await shoppingList(ctx)).toEqual(FIXTURE_LIST);
  });

  it("'only check if any amount is in stock': converts with a conversion, else takes the amount as is; new items go to list 1", async () => {
    const ctx = fx.context();
    const r = repo(ctx);
    const recipeId = await r.insert("recipes", {
      name: "Saffron test",
      base_servings: 1,
      desired_servings: 1,
    } as never);
    const position = { recipe_id: recipeId, product_id: 20, only_check_single_unit_in_stock: 1 };
    await r.insert("recipes_pos", { ...position, amount: 2, qu_id: 11 } as never);
    await r.insert("recipes_pos", { ...position, amount: 3, qu_id: 7 } as never);
    await r.insert("recipes_pos", {
      recipe_id: recipeId,
      product_id: 14,
      amount: 5.333,
      qu_id: 2,
    } as never);

    await addNotFulfilledProductsToShoppingList(ctx, recipeId);
    // Saffron: 1 + (2 - 1) * 12.5 + 3 (no conversion from unit 7); Yogurt: round(2.333, 2)
    expect(await shoppingList(ctx)).toEqual([
      ...withItem(4, [4, 20, 16.5, 4, 1]),
      [12, 14, 2.33, 2, 1],
    ]);
  });

  it("not_check_shoppinglist ignores the listed amount", async () => {
    const ctx = fx.context();
    await repo(ctx).update("recipes", { id: 3 }, { not_check_shoppinglist: 1 });
    await addNotFulfilledProductsToShoppingList(ctx, 3);
    expect(await shoppingList(ctx)).toEqual(withItem(2, [2, 15, 14, 2, 1]));
  });

  it("an unknown recipe does nothing", async () => {
    const ctx = fx.context();
    await addNotFulfilledProductsToShoppingList(ctx, 99);
    expect(await shoppingList(ctx)).toEqual(FIXTURE_LIST);
  });
});

describe("copyRecipe (edge)", () => {
  it("legacy parity: recipe, positions and nestings", async () => {
    await expectTriggerParity(
      "edge",
      (oracle) => {
        oracle.exec(
          "INSERT INTO recipes (name, description, picture_file_name, base_servings, desired_servings, not_check_shoppinglist, type, product_id) SELECT 'Copy of Lasagne', description, picture_file_name, base_servings, desired_servings, not_check_shoppinglist, type, product_id FROM recipes WHERE id = 3",
        );
        const [{ id }] = oracle.all("SELECT last_insert_rowid() AS id") as [{ id: number }];
        oracle.exec(
          `INSERT INTO recipes_pos (recipe_id, product_id, amount, note, qu_id, only_check_single_unit_in_stock, ingredient_group, not_check_stock_fulfillment, variable_amount, price_factor) SELECT ${id}, product_id, amount, note, qu_id, only_check_single_unit_in_stock, ingredient_group, not_check_stock_fulfillment, variable_amount, price_factor FROM recipes_pos WHERE recipe_id = 3`,
        );
        oracle.exec(
          `INSERT INTO recipes_nestings (recipe_id, includes_recipe_id, servings) SELECT ${id}, includes_recipe_id, servings FROM recipes_nestings WHERE recipe_id = 3`,
        );
      },
      async (_repo, ctx) => {
        expect(await copyRecipe(ctx, 3)).toBe(6);
      },
      ["recipes", "recipes_pos", "recipes_nestings"],
    );
  });

  it("an unknown recipe throws", async () => {
    await expect(copyRecipe(fx.context(), 99)).rejects.toThrow("Recipe does not exist");
  });
});

describe("fulfillment (edge)", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("one recipe: its recipes_resolved row", async () => {
    expect(await getRecipeFulfillment(fx.context(), 3)).toMatchObject({
      recipe_id: 3,
      need_fulfilled: 0,
      need_fulfilled_with_shopping_list: 0,
      missing_products_count: 1,
      costs: 16.8425,
      costs_per_serving: 4.210625,
      product_names_comma_separated:
        "Tomatoes,Saffron,Flour,Salt,Milk,Milk,Pasta,Cheese,Ground meat",
    });
  });

  it("all recipes, with query options", async () => {
    const ctx = fx.context();
    expect(await getRecipesFulfillment(ctx)).toHaveLength(15);
    const fulfilled = await getRecipesFulfillment(ctx, { where: { need_fulfilled: 1 } });
    expect(fulfilled.map((r) => r.recipe_id).sort()).toEqual([-11, -5, 4, 5].sort());
  });

  it("an unknown recipe throws", async () => {
    await expect(getRecipeFulfillment(fx.context(), 99)).rejects.toThrow("Recipe does not exist");
  });
});
