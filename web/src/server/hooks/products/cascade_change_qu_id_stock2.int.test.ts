// Owner WP: P2-04
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";
import { legacyWithReplayedCascade } from "@/server/services/products/testing";

const MESSAGE =
  "qu_id_stock can only be changed when a corresponding QU conversion (old QU => new QU) exists when the product was once added to stock";

/** `expectTriggerParity` that also requires the legacy RAISE on both sides. */
const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = [
  "products",
  "chores",
  "meal_plan",
  "recipes_pos",
  "shopping_list",
  "stock",
  "stock_log",
  "quantity_unit_conversions",
  "cache__quantity_unit_conversions_resolved",
];

describe("cascade_change_qu_id_stock2 trigger parity", () => {
  it("converts all amounts with the old → new unit factor", () =>
    parity(
      "edge",
      legacyWithReplayedCascade(1, 7, "UPDATE products SET qu_id_stock = 7 WHERE id = 1"),
      (repo) => repo.update("products", { id: 1 }, { qu_id_stock: 7 }),
      TABLES,
    ));

  it("converts with a default conversion", () =>
    parity(
      "edge",
      legacyWithReplayedCascade(8, 5, "UPDATE products SET qu_id_stock = 5 WHERE id = 8"),
      (repo) => repo.update("products", { id: 8 }, { qu_id_stock: 5 }),
      TABLES,
    ));

  it("rejects a change without conversion once in stock", () =>
    rejects(
      "edge",
      legacyWithReplayedCascade(16, 14, "UPDATE products SET qu_id_stock = 14 WHERE id = 16"),
      (repo) => repo.update("products", { id: 16 }, { qu_id_stock: 14 }),
      TABLES,
    ));

  it("keeps amounts (factor 1) for a product never in stock", () =>
    parity(
      "edge",
      legacyWithReplayedCascade(20, 14, "UPDATE products SET qu_id_stock = 14 WHERE id = 20"),
      (repo) => repo.update("products", { id: 20 }, { qu_id_stock: 14 }),
      TABLES,
    ));

  it("converts chores amounts", () =>
    parity(
      "edge",
      legacyWithReplayedCascade(16, 5, "UPDATE products SET qu_id_stock = 5 WHERE id = 16"),
      (repo) => repo.update("products", { id: 16 }, { qu_id_stock: 5 }),
      TABLES,
    ));

  it("converts meal plan amounts", () =>
    parity(
      "edge",
      legacyWithReplayedCascade(14, 3, "UPDATE products SET qu_id_stock = 3 WHERE id = 14"),
      (repo) => repo.update("products", { id: 14 }, { qu_id_stock: 3 }),
      TABLES,
    ));
});
