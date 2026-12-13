// Owner WP: P2-04
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";
import { legacyWithoutCascade as legacy } from "@/server/services/products/testing";

const MESSAGE = "A product cannot reference itself as a parent product";

/** `expectTriggerParity` that also requires the legacy RAISE on both sides. */
const rejects = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toContain(MESSAGE);
};

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = [
  "products",
  "quantity_unit_conversions",
  "cache__quantity_unit_conversions_resolved",
];

describe("prevent_self_referenced_parent_product_INS trigger parity", () => {
  it("rejects a product that is its own parent", () =>
    rejects(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, parent_product_id) VALUES ('P2-04 test', 1, 4, 4, 21)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          parent_product_id: 21,
        }),
      TABLES,
    ));

  it("accepts another parent", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, parent_product_id) VALUES ('P2-04 test', 1, 4, 4, 2)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          parent_product_id: 2,
        }),
      TABLES,
    ));
});
