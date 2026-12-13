// Owner WP: P2-10
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const MESSAGE = "Provided qu_id doesn't have a related conversion for that product";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};
const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

const TABLES = ["recipes_pos"];

describe("recipes_pos_qu_id_default trigger parity", () => {
  it("defaults qu_id to the product's stock unit", () =>
    parity(
      "edge",
      "INSERT INTO recipes_pos (recipe_id, product_id, amount) VALUES (1, 2, 1)",
      (repo) => repo.insert("recipes_pos", { recipe_id: 1, product_id: 2, amount: 1 }),
      TABLES,
    ));

  it("replaces an empty qu_id", () =>
    parity(
      "edge",
      "INSERT INTO recipes_pos (recipe_id, product_id, amount, qu_id) VALUES (1, 2, 1, '')",
      (repo) =>
        repo.insert("recipes_pos", { recipe_id: 1, product_id: 2, amount: 1, qu_id: "" as never }),
      TABLES,
    ));

  it("rejects a unit without a conversion", () =>
    rejects(
      "edge",
      "INSERT INTO recipes_pos (recipe_id, product_id, amount, qu_id) VALUES (1, 2, 1, 999)",
      (repo) => repo.insert("recipes_pos", { recipe_id: 1, product_id: 2, amount: 1, qu_id: 999 }),
      TABLES,
    ));

  it("accepts any unit with only_check_single_unit_in_stock", () =>
    parity(
      "edge",
      "INSERT INTO recipes_pos (recipe_id, product_id, amount, qu_id, only_check_single_unit_in_stock) VALUES (1, 2, 1, 999, 1)",
      (repo) =>
        repo.insert("recipes_pos", {
          recipe_id: 1,
          product_id: 2,
          amount: 1,
          qu_id: 999,
          only_check_single_unit_in_stock: 1,
        }),
      TABLES,
    ));

  it("rejects an unknown product", () =>
    rejects(
      "edge",
      "INSERT INTO recipes_pos (recipe_id, product_id, amount) VALUES (1, 9999, 1)",
      (repo) => repo.insert("recipes_pos", { recipe_id: 1, product_id: 9999, amount: 1 }),
      TABLES,
    ));
});
