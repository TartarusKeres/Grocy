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

describe("enforce_min_stock_amount_for_cumulated_childs_UPD trigger parity", () => {
  it("clears the children's min stock amount of a cumulating parent", () =>
    parity(
      "edge",
      legacy("UPDATE products SET description = 'changed' WHERE id = 2"),
      (repo) => repo.update("products", { id: 2 }, { description: "changed" }),
      TABLES,
    ));

  it("clears it when cumulating is switched on", () =>
    parity(
      "edge",
      legacy("UPDATE products SET cumulate_min_stock_amount_of_sub_products = 1 WHERE id = 5"),
      (repo) =>
        repo.update("products", { id: 5 }, { cumulate_min_stock_amount_of_sub_products: 1 }),
      TABLES,
    ));

  it("keeps it for a non-cumulating parent", () =>
    parity(
      "edge",
      legacy("UPDATE products SET description = 'changed' WHERE id = 5"),
      (repo) => repo.update("products", { id: 5 }, { description: "changed" }),
      TABLES,
    ));

  it("keeps it when the child is updated", () =>
    parity(
      "edge",
      legacy("UPDATE products SET min_stock_amount = 7 WHERE id = 3"),
      (repo) => repo.update("products", { id: 3 }, { min_stock_amount: 7 }),
      TABLES,
    ));
});
