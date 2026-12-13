// Owner WP: P2-04
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";
import { legacyWithoutCascade as legacy } from "@/server/services/products/testing";

const MESSAGE = "Unsupported product nesting level detected (currently only 1 level is supported)";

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

describe("enfore_product_nesting_level trigger parity", () => {
  it("rejects a parent for a product that has sub products", () =>
    rejects(
      "edge",
      legacy("UPDATE products SET parent_product_id = 5 WHERE id = 2"),
      (repo) => repo.update("products", { id: 2 }, { parent_product_id: 5 }),
      TABLES,
    ));

  it("accepts a parent for a product without sub products", () =>
    parity(
      "edge",
      legacy("UPDATE products SET parent_product_id = 5 WHERE id = 3"),
      (repo) => repo.update("products", { id: 3 }, { parent_product_id: 5 }),
      TABLES,
    ));

  it("accepts removing the parent of a parent product", () =>
    parity(
      "edge",
      legacy("UPDATE products SET parent_product_id = NULL WHERE id = 2"),
      (repo) => repo.update("products", { id: 2 }, { parent_product_id: null }),
      TABLES,
    ));
});
