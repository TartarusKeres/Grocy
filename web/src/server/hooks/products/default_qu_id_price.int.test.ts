// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";
import { legacyWithoutCascade as legacy } from "@/server/services/products/testing";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = [
  "products",
  "quantity_unit_conversions",
  "cache__quantity_unit_conversions_resolved",
];

describe("default_qu_id_price trigger parity", () => {
  it("defaults a missing price unit to the purchase unit", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock) VALUES ('P2-04 test', 1, 4, 4)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
        }),
      TABLES,
    ));

  it("defaults a price unit of 0", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, qu_id_price) VALUES ('P2-04 test', 1, 4, 4, 0)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          qu_id_price: 0,
        }),
      TABLES,
    ));

  it("keeps a price unit", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, qu_id_price) VALUES ('P2-04 test', 1, 4, 4, 5)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          qu_id_price: 5,
        }),
      TABLES,
    ));

  it("keeps an empty price unit", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, qu_id_price) VALUES ('P2-04 test', 1, 4, 4, '')",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          qu_id_price: "" as never,
        }),
      TABLES,
    ));
});
