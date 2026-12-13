// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = [
  "products",
  "stock",
  "stock_log",
  "product_barcodes",
  "quantity_unit_conversions",
  "recipes_pos",
  "recipes",
  "meal_plan",
  "shopping_list",
];

describe("cascade_product_removal trigger parity", () => {
  it.each([1, 8, 20])("removes everything of product %i (edge)", (id) =>
    parity(
      "edge",
      `DELETE FROM products WHERE id = ${id}`,
      (repo) => repo.delete("products", { id }),
      TABLES,
    ),
  );
  // Product 14 has a meal plan entry: deleting it runs P2-12's meal plan hooks (still stubs), which
  // rebuild the internal meal plan recipes. Compare everything else.
  it("removes a product with a meal plan entry (edge)", () =>
    parity(
      "edge",
      "DELETE FROM products WHERE id = 14",
      (repo) => repo.delete("products", { id: 14 }),
      TABLES.filter((t) => t !== "recipes"),
    ));
  it("removes a product (demo)", () =>
    parity(
      "demo",
      "DELETE FROM products WHERE id = 2",
      (repo) => repo.delete("products", { id: 2 }),
      TABLES,
    ));
});
