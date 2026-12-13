// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("remove_conversions trigger parity", () => {
  it.each([11, 6])("removes the conversions of deleted unit %i", (id) =>
    parity(
      "edge",
      `DELETE FROM quantity_units WHERE id = ${id}`,
      (repo) => repo.delete("quantity_units", { id }),
      TABLES,
    ),
  );
});
