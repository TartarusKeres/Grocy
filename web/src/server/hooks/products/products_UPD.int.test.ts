// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectTriggerParity, type SqliteOracle } from "../../../../tests/helpers";

const TABLES = ["quantity_unit_conversions", "cache__quantity_unit_conversions_resolved"];

/**
 * The oracle's SQLite (newer than legacy's 3.46) cannot compile any write to `products` while
 * `cascade_change_qu_id_stock` exists ("VIEWs and/or subqueries nested too deep": its 14 subqueries
 * on the recursive view). These tests never change `qu_id_stock`, so its `WHEN` is false and
 * dropping it changes nothing.
 */
const legacy = (sql: string) => (oracle: SqliteOracle) => {
  oracle.exec("DROP TRIGGER cascade_change_qu_id_stock");
  oracle.exec(sql);
};

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("products_UPD trigger parity", () => {
  it("re-caches the product's conversions on any update", () =>
    parity(
      "edge",
      legacy("UPDATE products SET description = 'changed' WHERE id = 8"),
      (repo) => repo.update("products", { id: 8 }, { description: "changed" }),
      TABLES,
    ));
});
