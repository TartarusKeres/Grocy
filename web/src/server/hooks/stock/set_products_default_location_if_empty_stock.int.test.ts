// Owner WP: P2-05
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const sql = (productId: number, location: string) =>
  `INSERT INTO stock (product_id, amount, best_before_date, purchased_date, stock_id, location_id) VALUES (${productId}, 1, '2026-02-01', '2026-01-15', 'p205b', ${location})`;
const values = (productId: number, location: number | string | null) => ({
  product_id: productId,
  amount: 1,
  best_before_date: "2026-02-01",
  purchased_date: "2026-01-15",
  stock_id: "p205b",
  location_id: location as never,
});

describe("set_products_default_location_if_empty_stock trigger parity", () => {
  it("sets the product's default location when none is given", () =>
    parity("edge", sql(10, "NULL"), (repo) => repo.insert("stock", values(10, null)), ["stock"]));

  it("keeps a given location", () =>
    parity("edge", sql(10, "3"), (repo) => repo.insert("stock", values(10, 3)), ["stock"]));

  it("keeps an empty-string location (not NULL)", () =>
    parity("edge", sql(10, "''"), (repo) => repo.insert("stock", values(10, "")), ["stock"]));

  it("sets NULL for an unknown product", () =>
    parity("edge", sql(999, "NULL"), (repo) => repo.insert("stock", values(999, null)), ["stock"]));
});
