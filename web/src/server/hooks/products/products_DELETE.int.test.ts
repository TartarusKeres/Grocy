// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("products_DELETE trigger parity", () => {
  it("drops the product's cached conversions", () =>
    parity(
      "edge",
      "DELETE FROM products WHERE id = 2",
      (repo) => repo.delete("products", { id: 2 }),
      ["cache__quantity_unit_conversions_resolved"],
    ));
});
