// Owner WP: P2-05
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

describe("stock_next_use INSTEAD OF trigger parity", () => {
  it("stock_next_use_INS inserts into stock", () =>
    parity(
      "edge",
      "INSERT INTO stock_next_use (product_id, amount, best_before_date, purchased_date, stock_id, price, open, opened_date, location_id, shopping_location_id, note) VALUES (1, 500, '2026-01-30', '2026-01-15', 'p205c', 1.1, 0, NULL, 2, 1, 'via view')",
      (repo) =>
        repo.insert("stock_next_use", {
          product_id: 1,
          amount: 500,
          best_before_date: "2026-01-30",
          purchased_date: "2026-01-15",
          stock_id: "p205c",
          price: 1.1,
          open: 0,
          opened_date: null,
          location_id: 2,
          shopping_location_id: 1,
          note: "via view",
        } as never),
      ["stock"],
    ));

  it("stock_next_use_INS without a location gets the product's default (stock hooks fire)", () =>
    parity(
      "edge",
      "INSERT INTO stock_next_use (product_id, amount, best_before_date, purchased_date, stock_id, open) VALUES (10, 6, '2026-03-01', '2026-01-15', 'p205d', 0)",
      (repo) =>
        repo.insert("stock_next_use", {
          product_id: 10,
          amount: 6,
          best_before_date: "2026-03-01",
          purchased_date: "2026-01-15",
          stock_id: "p205d",
          open: 0,
        } as never),
      ["stock"],
    ));

  it("stock_next_use_UPD updates one stock entry", () =>
    parity(
      "edge",
      "UPDATE stock_next_use SET amount = 5, note = 'changed' WHERE id = 1",
      (repo) =>
        repo.update("stock_next_use", { id: 1 } as never, { amount: 5, note: "changed" } as never),
      ["stock"],
    ));

  it("stock_next_use_UPD updates every entry of a product", () =>
    parity(
      "edge",
      "UPDATE stock_next_use SET open = 1, opened_date = '2026-01-15' WHERE product_id = 1",
      (repo) =>
        repo.update(
          "stock_next_use",
          { product_id: 1 } as never,
          { open: 1, opened_date: "2026-01-15" } as never,
        ),
      ["stock"],
    ));

  it("stock_next_use_DEL deletes the stock entry", () =>
    parity(
      "edge",
      "DELETE FROM stock_next_use WHERE id = 2",
      (repo) => repo.delete("stock_next_use", { id: 2 } as never),
      ["stock"],
    ));

  it("stock_next_use_DEL deletes every entry of a product", () =>
    parity(
      "edge",
      "DELETE FROM stock_next_use WHERE product_id = 1",
      (repo) => repo.delete("stock_next_use", { product_id: 1 } as never),
      ["stock"],
    ));
});
