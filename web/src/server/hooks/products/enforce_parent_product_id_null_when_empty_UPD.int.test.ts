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

describe("enforce_parent_product_id_null_when_empty_UPD trigger parity", () => {
  it("turns an empty parent into NULL", () =>
    parity(
      "edge",
      legacy("UPDATE products SET parent_product_id = '' WHERE id = 3"),
      (repo) => repo.update("products", { id: 3 }, { parent_product_id: "" as never }),
      TABLES,
    ));

  it("re-updates a product without parent", () =>
    parity(
      "edge",
      legacy("UPDATE products SET description = 'changed' WHERE id = 8"),
      (repo) => repo.update("products", { id: 8 }, { description: "changed" }),
      TABLES,
    ));

  it("keeps a parent", () =>
    parity(
      "edge",
      legacy("UPDATE products SET description = 'changed' WHERE id = 3"),
      (repo) => repo.update("products", { id: 3 }, { description: "changed" }),
      TABLES,
    ));
});
