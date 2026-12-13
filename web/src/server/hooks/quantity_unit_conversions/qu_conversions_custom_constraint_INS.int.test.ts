// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("qu_conversions_custom_constraint_INS trigger parity", () => {
  it("rejects a duplicate default conversion", () =>
    parity(
      "edge",
      "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor) VALUES (5, 4, 3)",
      (repo) => repo.insert("quantity_unit_conversions", { from_qu_id: 5, to_qu_id: 4, factor: 3 }),
      TABLES,
    ));

  it("rejects a duplicate product conversion", () =>
    parity(
      "edge",
      "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor, product_id) VALUES (9, 8, 3, 10)",
      (repo) =>
        repo.insert("quantity_unit_conversions", {
          from_qu_id: 9,
          to_qu_id: 8,
          factor: 3,
          product_id: 10,
        }),
      TABLES,
    ));

  it("treats '' as a product of its own and NULL like 0", () =>
    parity(
      "edge",
      [
        "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor, product_id) VALUES (12, 11, 3, 0)",
      ],
      (repo) =>
        repo.insert("quantity_unit_conversions", {
          from_qu_id: 12,
          to_qu_id: 11,
          factor: 3,
          product_id: 0,
        }),
      TABLES,
    ));

  it("rejects a conversion whose inverse already exists", () =>
    parity(
      "demo",
      "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor, product_id) VALUES (2, 9, 3, 5)",
      (repo) =>
        repo.insert("quantity_unit_conversions", {
          from_qu_id: 2,
          to_qu_id: 9,
          factor: 3,
          product_id: 5,
        }),
      TABLES,
    ));
});
