// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

const TABLES = ["recipes", "recipes_pos", "recipes_nestings", "meal_plan"];

// Recipes on the meal plan (3, 4, 5): see remove_recipe_from_meal_plans.int.test.ts.
describe("cascade_recipe_removal trigger parity", () => {
  it.each([1, 2, -6])("deletes recipe %s", (id) =>
    parity(
      "edge",
      `DELETE FROM recipes WHERE id = ${id}`,
      (repo) => repo.delete("recipes", { id }),
      TABLES,
    ),
  );
});
