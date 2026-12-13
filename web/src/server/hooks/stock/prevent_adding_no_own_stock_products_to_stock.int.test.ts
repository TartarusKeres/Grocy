// Owner WP: P2-05
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const insert = (productId: number) =>
  `INSERT INTO stock (product_id, amount, best_before_date, purchased_date, stock_id, price, location_id) VALUES (${productId}, 2, '2026-02-01', '2026-01-15', 'p205a', 1.5, 2)`;
const values = (productId: number) => ({
  product_id: productId,
  amount: 2,
  best_before_date: "2026-02-01",
  purchased_date: "2026-01-15",
  stock_id: "p205a",
  price: 1.5,
  location_id: 2,
});

describe("prevent_adding_no_own_stock_products_to_stock trigger parity", () => {
  it("rejects stock of a no_own_stock product", async () => {
    const result = await expectTriggerParity(
      "edge",
      insert(2),
      (repo) => repo.insert("stock", values(2)),
      ["stock"],
    );
    expect(result.error).toBe("no_own_stock = 1 products can't be added to stock");
  });

  it("allows stock of a normal product", async () => {
    const result = await expectTriggerParity(
      "edge",
      insert(1),
      (repo) => repo.insert("stock", values(1)),
      ["stock"],
    );
    expect(result.error).toBeUndefined();
  });
});
