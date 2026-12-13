// Owner WP: P5-13
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { loadRecipesOverview, parseRecipeParam, recipePictureUrl } from "./load";

const fx = setupFixtureDatabase("edge");

describe("loadRecipesOverview (edge fixture)", () => {
  it("lists normal recipes by name and selects the first one by default", async () => {
    const data = await loadRecipesOverview(fx.context(), null);
    expect(data.recipes.map((r) => r.name)).toEqual([
      "Bolognese sauce",
      "Eggs on toast",
      "Lasagne",
      "Pizza",
      "Tomato base",
    ]);
    expect(data.selectedId).toBe(2);
    expect(data.details.map((d) => d.name)).toEqual(["Bolognese sauce", "Tomato base"]);
    expect(data.mealPlanSections.map((s) => s.id)).toEqual([-1, 1, 2]);
    const lasagne = data.recipes.find((r) => r.id === 3);
    expect(lasagne?.picture_url).toBe(
      "/api/files/recipepictures/bGFzYWduZS5qcGc%3D?force_serve_as=picture&best_fit_width=400",
    );
  });

  it("resolves included recipes with the selected recipe's amounts", async () => {
    const data = await loadRecipesOverview(fx.context(), 3);
    expect(data.details.map((d) => d.name)).toEqual(["Lasagne", "Bolognese sauce", "Tomato base"]);
    const [lasagne, , tomatoBase] = data.details;
    // ORDER BY ingredient_group ASC (NULL first), ties in view order.
    expect(lasagne?.ingredients.map((i) => i.recipe_pos_id)).toEqual([5, 9, 7, 8, 6]);
    expect(lasagne?.ingredients.map((i) => i.ingredient_group)).toEqual([
      null,
      null,
      "Bechamel",
      "Bechamel",
      "Topping",
    ]);
    // Position 6 uses a sub product of its parent product.
    expect(
      lasagne?.ingredients.find((i) => i.recipe_pos_id === 6)?.effective_product_name,
    ).not.toBeNull();
    // Tomato base's first position, as part of Lasagne: 16 needed, 13 missing.
    const pos1 = tomatoBase?.ingredients.find((i) => i.recipe_pos_id === 1);
    expect(pos1).toMatchObject({ missing_amount: 13, status: "notenoughinstock" });
    expect(data.missingProducts.map((p) => p.product_id)).toEqual([15]);
  });

  it("shows no panel for an unknown recipe", async () => {
    const data = await loadRecipesOverview(fx.context(), 999);
    expect(data.selectedId).toBeNull();
    expect(data.details).toEqual([]);
  });

  it("parses the recipe parameter and builds picture URLs", () => {
    expect(parseRecipeParam("3")).toBe(3);
    expect(parseRecipeParam(["4", "5"])).toBe(4);
    expect(parseRecipeParam("x")).toBeNull();
    expect(parseRecipeParam(undefined)).toBeNull();
    expect(recipePictureUrl(null)).toBeNull();
  });
});
