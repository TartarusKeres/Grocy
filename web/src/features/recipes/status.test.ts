// Owner WP: P5-13
import { describe, expect, it } from "vitest";

import { missingIngredientText, recipeStatus, recipeStatusText } from "./status";

describe("recipe status texts", () => {
  it("checks need_fulfilled first, then the shopping list", () => {
    expect(recipeStatus(1, 0)).toBe("Xenoughinstock");
    expect(recipeStatus("0", "1")).toBe("enoughinstockwithshoppinglist");
    expect(recipeStatus(0, 0)).toBe("notenoughinstock");
  });

  it("uses the legacy wording and plurals", () => {
    expect(recipeStatusText("Xenoughinstock", 0)).toBe("Enough in stock");
    expect(recipeStatusText("notenoughinstock", 1)).toBe(
      "Not enough in stock, 1 ingredient missing",
    );
    expect(recipeStatusText("enoughinstockwithshoppinglist", 3)).toBe(
      "Not enough in stock, 3 ingredients missing but already on the shopping list",
    );
    expect(missingIngredientText(13, 2.005)).toBe(
      "Not enough in stock, 13 missing, 2.01 already on shopping list",
    );
  });
});
