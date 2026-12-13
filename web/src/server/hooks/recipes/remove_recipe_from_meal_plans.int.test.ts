// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

// Only `meal_plan`: legacy's meal_plan DELETE triggers (P2-12, still stubs) rebuild the internal
// `mealplan-*` recipes, so `recipes*` match only once P2-12 lands (note sent to P2-12).
const TABLES = ["meal_plan"];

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
