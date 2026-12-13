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

describe("prevent_self_nested_recipes_INS trigger parity", () => {
  it("rejects a self nesting", () =>
    rejects(
      "edge",
      "INSERT INTO recipes_nestings (recipe_id, includes_recipe_id) VALUES (5, 5)",
      (repo) => repo.insert("recipes_nestings", { recipe_id: 5, includes_recipe_id: 5 }),
      TABLES,
    ));

  it("accepts a self nesting into an empty table (legacy quirk)", () =>
    parity(
      "empty",
      "INSERT INTO recipes_nestings (recipe_id, includes_recipe_id) VALUES (1, 1)",
      (repo) => repo.insert("recipes_nestings", { recipe_id: 1, includes_recipe_id: 1 }),
      TABLES,
    ));
});
