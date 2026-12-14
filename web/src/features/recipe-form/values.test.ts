// Owner WP: P5-14
import { describe, expect, it } from "vitest";

import type { RecipePosRow } from "./types";
import {
  ingredientListAmount,
  ingredientRequestBody,
  initialIngredientValues,
  initialRecipeValues,
  recipeRequestBody,
  recipeSaveTarget,
} from "./values";

const conversions = [
  {
    product_id: 1,
    from_qu_id: 6,
    to_qu_id: 7,
    to_qu_name: "Liter",
    to_qu_name_plural: null,
    factor: 0.001,
  },
  {
    product_id: 1,
    from_qu_id: 6,
    to_qu_id: 6,
    to_qu_name: "ml",
    to_qu_name_plural: null,
    factor: 1,
  },
];

const pos: RecipePosRow = {
  id: 4,
  recipe_id: 2,
  product_id: 1,
  amount: 500,
  note: null,
  qu_id: 7,
  only_check_single_unit_in_stock: 0,
  ingredient_group: null,
  not_check_stock_fulfillment: 0,
  variable_amount: null,
  price_factor: 0.5,
  round_up: 0,
};

describe("recipe form values", () => {
  it("defaults create mode to 1 serving", () => {
    expect(initialRecipeValues(null)).toEqual({
      name: "",
      base_servings: 1,
      not_check_shoppinglist: 0,
      product_id: null,
      description: "",
    });
  });

  it("builds the body and the save targets", () => {
    expect(
      recipeRequestBody({
        name: "Soup",
        base_servings: 3,
        not_check_shoppinglist: 1,
        product_id: null,
        description: null,
      }),
    ).toEqual({
      name: "Soup",
      base_servings: 3,
      not_check_shoppinglist: 1,
      product_id: null,
      description: "",
    });
    expect(recipeSaveTarget("continue", 7)).toBe("/recipe/7");
    expect(recipeSaveTarget("return", 7)).toBe("/recipes?recipe=7");
  });
});

describe("ingredientListAmount (recipeform.blade.php amount column)", () => {
  it("converts the stock amount to the ingredient unit", () => {
    expect(ingredientListAmount(pos, 6, conversions)).toBeCloseTo(0.5);
  });

  it("keeps the amount without a conversion or in any-unit mode", () => {
    expect(ingredientListAmount({ ...pos, qu_id: 99 }, 6, conversions)).toBe(500);
    expect(
      ingredientListAmount({ ...pos, only_check_single_unit_in_stock: 1 }, 6, conversions),
    ).toBe(500);
  });

  it("treats a non-numeric amount as 0", () => {
    expect(ingredientListAmount({ ...pos, amount: "4 or 5" as never }, 6, conversions)).toBe(0);
  });
});

describe("ingredient form values", () => {
  it("defaults create mode to amount 1 and price factor 1", () => {
    expect(initialIngredientValues(null, false, 1, 2)).toMatchObject({
      product_id: null,
      display_amount: 1,
      price_factor: 1,
      not_check_stock_fulfillment: 0,
    });
  });

  it("shows the stored amount in the ingredient unit and checks the product default", () => {
    const v = initialIngredientValues(pos, true, 0.001, 4);
    expect(v.display_amount).toBe(0.5);
    expect(v.amount).toBe(500);
    expect(v.not_check_stock_fulfillment).toBe(1);
    expect(
      initialIngredientValues({ ...pos, only_check_single_unit_in_stock: 1 }, false, 0.001, 4)
        .display_amount,
    ).toBe(500);
  });

  it("builds the recipes_pos body; price factor 1 without price tracking", () => {
    const values = initialIngredientValues(pos, false, 0.001, 4);
    expect(ingredientRequestBody(values, 2, true)).toEqual({
      recipe_id: 2,
      product_id: 1,
      only_check_single_unit_in_stock: 0,
      amount: 500,
      qu_id: 7,
      variable_amount: "",
      round_up: 0,
      not_check_stock_fulfillment: 0,
      ingredient_group: "",
      note: "",
      price_factor: 0.5,
    });
    expect(ingredientRequestBody(values, 2, false).price_factor).toBe(1);
  });
});
