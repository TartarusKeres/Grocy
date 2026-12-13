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

describe("prevent_self_referenced_parent_product_UPD trigger parity", () => {
  it("rejects a product that is its own parent", () =>
    rejects(
      "edge",
      legacy("UPDATE products SET parent_product_id = 9 WHERE id = 9"),
      (repo) => repo.update("products", { id: 9 }, { parent_product_id: 9 }),
      TABLES,
    ));

  it("accepts another parent", () =>
    parity(
      "edge",
      legacy("UPDATE products SET parent_product_id = 5 WHERE id = 9"),
      (repo) => repo.update("products", { id: 9 }, { parent_product_id: 5 }),
      TABLES,
    ));
});
