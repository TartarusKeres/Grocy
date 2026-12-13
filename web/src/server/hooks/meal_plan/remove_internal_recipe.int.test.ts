// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["meal_plan", "recipes", "recipes_nestings", "recipes_pos"];

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

describe("remove_internal_recipe trigger parity", () => {
  it.each([1, 2, 3, 4, 5, 6])("deletes entry %s", (id) =>
    parity(
      "edge",
      `DELETE FROM meal_plan WHERE id = ${id}`,
      (repo) => repo.delete("meal_plan", { id }),
      TABLES,
    ),
  );

  it("deletes every entry", () =>
    parity("edge", "DELETE FROM meal_plan", (repo) => repo.delete("meal_plan", {}), TABLES));
});
