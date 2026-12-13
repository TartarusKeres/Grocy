// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("quantity_unit_conversions_INS trigger parity", () => {
  it("adds the inverse of a default conversion and refreshes the cache", () =>
    parity(
      "edge",
      "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor) VALUES (13, 4, 3)",
      (repo) =>
        repo.insert("quantity_unit_conversions", { from_qu_id: 13, to_qu_id: 4, factor: 3 }),
      TABLES,
    ));

  it.each(["edge", "demo"] as const)("adds the inverse of a product conversion (%s)", (fixture) =>
    parity(
      fixture,
      "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor, product_id) VALUES (13, 6, 7, 10)",
      (repo) =>
        repo.insert("quantity_unit_conversions", {
          from_qu_id: 13,
          to_qu_id: 6,
          factor: 7,
          product_id: 10,
        }),
      TABLES,
    ),
  );
});
