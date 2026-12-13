// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const MESSAGE = "Recursive nested recipe detected";

const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

const TABLES = ["recipes_nestings"];

describe("prevent_self_nested_recipes_UPD trigger parity", () => {
  it("rejects a self nesting", () =>
    rejects(
      "edge",
      "UPDATE recipes_nestings SET includes_recipe_id = 4 WHERE id = 3",
      (repo) => repo.update("recipes_nestings", { id: 3 }, { includes_recipe_id: 4 }),
      TABLES,
    ));
});
