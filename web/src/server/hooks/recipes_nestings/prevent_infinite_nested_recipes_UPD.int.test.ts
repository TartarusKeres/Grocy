// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const MESSAGE = "Recursive nested recipe detected";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};
const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

const TABLES = ["recipes_nestings"];

describe("prevent_infinite_nested_recipes_UPD trigger parity", () => {
  it("rejects an update that closes a cycle", () =>
    rejects(
      "edge",
      "UPDATE recipes_nestings SET recipe_id = 1, includes_recipe_id = 3 WHERE id = 3",
      (repo) => repo.update("recipes_nestings", { id: 3 }, { recipe_id: 1, includes_recipe_id: 3 }),
      TABLES,
    ));

  it("accepts an update without a cycle", () =>
    parity(
      "edge",
      "UPDATE recipes_nestings SET servings = 5 WHERE id = 3",
      (repo) => repo.update("recipes_nestings", { id: 3 }, { servings: 5 }),
      TABLES,
    ));
});
