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

/**
 * Legacy's AFTER UPDATE triggers of P2-04 (`enforce_parent_product_id_null_when_empty_UPD` & co.)
 * update the product again, which re-runs the cache refresh and so shifts the cache ids. Until
 * P2-04 ports them, compare the cache rows (in id order) without their ids.
 */
const OPTIONS = { ignoreColumns: { cache__quantity_unit_conversions_resolved: ["id"] } };

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("products_default_qu_conversions_INS trigger parity", () => {
  it.each(["edge", "demo"] as const)(
    "adds 1:1 conversions for units without a resolved conversion (%s)",
    (fixture) =>
      parity(
        fixture,
        legacy(
          "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, qu_id_consume, qu_id_price) VALUES ('P2-03 test', 1, 5, 4, 12, 14)",
        ),
        (repo) =>
          repo.insert("products", {
            name: "P2-03 test",
            location_id: 1,
            qu_id_purchase: 5,
            qu_id_stock: 4,
            qu_id_consume: 12,
            qu_id_price: 14,
          }),
        TABLES,
        OPTIONS,
      ),
  );

  it("adds one conversion when purchase and price unit are the same", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, qu_id_consume, qu_id_price) VALUES ('P2-03 test', 1, 13, 4, 4, 13)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-03 test",
          location_id: 1,
          qu_id_purchase: 13,
          qu_id_stock: 4,
          qu_id_consume: 4,
          qu_id_price: 13,
        }),
      TABLES,
      OPTIONS,
    ));
});
