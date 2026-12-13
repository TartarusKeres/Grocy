// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

const TABLES = ["recipes"];

describe("recipes_desired_servings_default trigger parity", () => {
  it("copies base_servings", () =>
    parity(
      "edge",
      "INSERT INTO recipes (name, base_servings, desired_servings) VALUES ('P2-10 test', 3, 7)",
      (repo) =>
        repo.insert("recipes", { name: "P2-10 test", base_servings: 3, desired_servings: 7 }),
      TABLES,
    ));

  it("uses the default base_servings", () =>
    parity(
      "empty",
      "INSERT INTO recipes (name) VALUES ('P2-10 test')",
      (repo) => repo.insert("recipes", { name: "P2-10 test" }),
      TABLES,
    ));

  it("keeps an empty base_servings", () =>
    parity(
      "edge",
      "INSERT INTO recipes (name, base_servings) VALUES ('P2-10 test', '')",
      (repo) => repo.insert("recipes", { name: "P2-10 test", base_servings: "" as never }),
      TABLES,
    ));
});
