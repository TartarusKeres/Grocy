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

describe("enforce_min_stock_amount_for_cumulated_childs_INS trigger parity", () => {
  it("inserts a cumulating parent (no children yet)", () =>
    parity(
      "edge",
      legacy(
        "INSERT INTO products (name, location_id, qu_id_purchase, qu_id_stock, cumulate_min_stock_amount_of_sub_products) VALUES ('P2-04 test', 1, 4, 4, 1)",
      ),
      (repo) =>
        repo.insert("products", {
          name: "P2-04 test",
          location_id: 1,
          qu_id_purchase: 4,
          qu_id_stock: 4,
          cumulate_min_stock_amount_of_sub_products: 1,
        }),
      TABLES,
    ));
});
