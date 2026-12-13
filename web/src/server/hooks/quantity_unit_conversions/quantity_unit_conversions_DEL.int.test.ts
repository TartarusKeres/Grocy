// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("quantity_unit_conversions_DEL trigger parity", () => {
  it("deletes the inverse of a default conversion", () =>
    parity(
      "edge",
      "DELETE FROM quantity_unit_conversions WHERE id = 5",
      (repo) => repo.delete("quantity_unit_conversions", { id: 5 }),
      TABLES,
    ));

  it.each([11, 18])("deletes the inverse of product conversion %i", (id) =>
    parity(
      "edge",
      `DELETE FROM quantity_unit_conversions WHERE id = ${id}`,
      (repo) => repo.delete("quantity_unit_conversions", { id }),
      TABLES,
    ),
  );
});
