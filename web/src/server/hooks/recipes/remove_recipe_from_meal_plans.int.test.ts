// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

// The meal_plan DELETE trigger (P2-12) rebuilds the internal `mealplan-*` recipes.
const TABLES = ["meal_plan", "recipes", "recipes_pos", "recipes_nestings"];

describe("remove_recipe_from_meal_plans trigger parity", () => {
  it.each([3, 4, 5, 1])("deletes recipe %s", (id) =>
    parity(
      "edge",
      `DELETE FROM recipes WHERE id = ${id}`,
      (repo) => repo.delete("recipes", { id }),
      TABLES,
    ),
  );
});
