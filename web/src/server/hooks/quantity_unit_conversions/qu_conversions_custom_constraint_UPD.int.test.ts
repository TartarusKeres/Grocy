// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("qu_conversions_custom_constraint_UPD trigger parity", () => {
  it("rejects an update onto an existing conversion", () =>
    parity(
      "edge",
      "UPDATE quantity_unit_conversions SET from_qu_id = 4, to_qu_id = 11 WHERE id = 1",
      (repo) =>
        repo.update("quantity_unit_conversions", { id: 1 }, { from_qu_id: 4, to_qu_id: 11 }),
      TABLES,
    ));

  it("allows an update of the row itself", () =>
    parity(
      "edge",
      "UPDATE quantity_unit_conversions SET factor = 900 WHERE id = 1",
      (repo) => repo.update("quantity_unit_conversions", { id: 1 }, { factor: 900 }),
      TABLES,
    ));
});
