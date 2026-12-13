// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["meal_plan", "recipes", "recipes_nestings", "recipes_pos"];

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

describe("update_internal_recipe trigger parity", () => {
  it.each([
    ["servings of a recipe entry", 3, "recipe_servings = 5", { recipe_servings: 5 }],
    [
      "the day of a recipe entry (old shadow stays)",
      2,
      "day = '2026-01-20'",
      { day: "2026-01-20" },
    ],
    ["the recipe of an entry", 6, "recipe_id = 5", { recipe_id: 5 }],
    ["a product amount", 4, "product_amount = 7", { product_amount: 7 }],
    [
      "a recipe entry into a note",
      1,
      "type = 'note', recipe_id = NULL",
      { type: "note", recipe_id: null },
    ],
    [
      "a note into a recipe entry",
      5,
      "type = 'recipe', recipe_id = 3",
      { type: "recipe", recipe_id: 3 },
    ],
    ["recipe_id to ''", 3, "recipe_id = ''", { recipe_id: "" }],
    ["done only", 2, "done = 1", { done: 1 }],
  ] as const)("updates %s", (_label, id, set, changes) =>
    parity(
      "edge",
      `UPDATE meal_plan SET ${set} WHERE id = ${id}`,
      (repo) => repo.update("meal_plan", { id }, changes as never),
      TABLES,
    ),
  );

  it("updates every entry of a day", () =>
    parity(
      "edge",
      "UPDATE meal_plan SET recipe_servings = recipe_servings + 1 WHERE day = '2026-01-15'",
      (repo) =>
        repo.update("meal_plan", { day: "2026-01-15" }, (row) => ({
          recipe_servings: Number(row.recipe_servings) + 1,
        })),
      TABLES,
    ));
});
