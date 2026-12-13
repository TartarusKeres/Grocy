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

describe("enforce_parent_product_id_null_when_empty_INS trigger parity", () => {
  it("turns an empty parent into NULL", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, parent_product_id) VALUES ('P2-04 test', 1, 4, 4, '')",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          parent_product_id: "" as never,
        }),
      TABLES,
    ));

  it("updates a NULL parent (fires the UPDATE hooks)", () =>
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

  it("keeps a parent", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, parent_product_id) VALUES ('P2-04 test', 1, 4, 4, 5)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          parent_product_id: 5,
        }),
      TABLES,
    ));
});
