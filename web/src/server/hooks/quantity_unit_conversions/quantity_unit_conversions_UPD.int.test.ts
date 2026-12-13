// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("quantity_unit_conversions_UPD trigger parity", () => {
  it("updates the inverse of a default conversion", () =>
    parity(
      "edge",
      "UPDATE quantity_unit_conversions SET factor = 3 WHERE id = 5",
      (repo) => repo.update("quantity_unit_conversions", { id: 5 }, { factor: 3 }),
      TABLES,
    ));

  it("moves the inverse of a product conversion to new units", () =>
    parity(
      "edge",
      "UPDATE quantity_unit_conversions SET to_qu_id = 7, factor = 0.5 WHERE id = 15",
      (repo) => repo.update("quantity_unit_conversions", { id: 15 }, { to_qu_id: 7, factor: 0.5 }),
      TABLES,
    ));

  it("updates the inverse of a '' product conversion", () =>
    parity(
      "edge",
      "UPDATE quantity_unit_conversions SET factor = 20 WHERE id = 11",
      (repo) => repo.update("quantity_unit_conversions", { id: 11 }, { factor: 20 }),
      TABLES,
    ));
});
