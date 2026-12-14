// Owner WP: P5-14
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { loadIngredientFormData, loadRecipeFormData, parseRecipeArgument } from "./load";

const fx = setupFixtureDatabase("edge");

describe("loadRecipeFormData (RecipesController::RecipeEditForm)", () => {
  it("parses the route argument", () => {
    expect(parseRecipeArgument("new")).toBe("new");
    expect(parseRecipeArgument("3")).toBe(3);
    expect(parseRecipeArgument("-2")).toBe(-2);
    expect(parseRecipeArgument("x")).toBeNull();
    expect(parseRecipeArgument("")).toBeNull();
  });

  it("returns null for a missing recipe", async () => {
    expect(await loadRecipeFormData(fx.context(), 9999)).toBeNull();
  });

  it("loads create mode without sections", async () => {
    const d = (await loadRecipeFormData(fx.context(), "new"))!;
    expect(d.recipe).toBeNull();
    expect(d.ingredients).toEqual([]);
    expect(d.nestings).toEqual([]);
    // Only normal recipes are includable, ordered by name.
    expect(d.recipes.map((r) => r.name)).toEqual([
      "Bolognese sauce",
      "Eggs on toast",
      "Lasagne",
      "Pizza",
      "Tomato base",
    ]);
  });

  it("loads the ingredients with their display amounts and the nestings", async () => {
    const d = (await loadRecipeFormData(fx.context(), 1))!;
    expect(d.recipe).toMatchObject({ id: 1, name: "Tomato base", base_servings: 2 });
    expect(d.ingredients).toEqual([
      {
        id: 1,
        product_id: 15,
        product_name: "Tomatoes",
        amount: 4,
        qu_name: "Piece",
        qu_name_plural: "Pieces",
        variable_amount: null,
        note: null,
        ingredient_group: "Sauce",
      },
      {
        id: 2,
        product_id: 16,
        product_name: "Salt",
        amount: 5,
        qu_name: "Gram",
        qu_name_plural: "Grams",
        variable_amount: "a pinch",
        note: "To taste",
        ingredient_group: null,
      },
    ]);

    const bolognese = (await loadRecipeFormData(fx.context(), 2))!;
    // 0.1 in Milk's stock unit, shown in Liter (resolved factor 0.001).
    expect(bolognese.ingredients.find((i) => i.id === 4)?.amount).toBeCloseTo(0.0001, 10);
    expect(bolognese.nestings).toEqual([
      { id: 1, includes_recipe_id: 1, recipe_name: "Tomato base", servings: 2 },
    ]);
  });

  it("keeps the picture and the produced product", async () => {
    const d = (await loadRecipeFormData(fx.context(), 3))!;
    expect(d.recipe).toMatchObject({ picture_file_name: "lasagne.jpg", product_id: 18 });
  });
});

describe("loadIngredientFormData (RecipesController::RecipePosEditForm)", () => {
  it("returns null for a missing recipe or ingredient, or one of another recipe", async () => {
    expect(await loadIngredientFormData(fx.context(), 9999, "new")).toBeNull();
    expect(await loadIngredientFormData(fx.context(), 1, 9999)).toBeNull();
    expect(await loadIngredientFormData(fx.context(), 2, 1)).toBeNull();
  });

  it("loads create mode with active products only", async () => {
    const d = (await loadIngredientFormData(fx.context(), 1, "new"))!;
    expect(d.recipe).toEqual({ id: 1, name: "Tomato base" });
    expect(d.ingredient).toBeNull();
    expect(d.products.map((p) => p.id)).not.toContain(19); // inactive
    expect(d.conversions.length).toBeGreaterThan(0);
    expect(d.flags).toEqual({ stock: true, priceTracking: true });
  });

  it("loads an ingredient in edit mode with every product", async () => {
    const d = (await loadIngredientFormData(fx.context(), 1, 2))!;
    expect(d.ingredient).toMatchObject({
      id: 2,
      product_id: 16,
      amount: 5,
      qu_id: 4,
      variable_amount: "a pinch",
      note: "To taste",
      price_factor: 1,
    });
    expect(d.products.map((p) => p.id)).toContain(19);
    expect(d.products.find((p) => p.id === 16)?.not_check_stock_fulfillment_for_recipes).toBe(1);
  });
});
