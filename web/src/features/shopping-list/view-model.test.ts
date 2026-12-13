// Owner WP: P5-12
import { describe, expect, it } from "vitest";

import {
  compareNoCase,
  displayAmount,
  filterByStatus,
  purchaseUrl,
  statusText,
  STATUS_FILTER,
} from "./view-model";

const conversions = [{ product_id: 7, from_qu_id: 2, to_qu_id: 3, factor: 0.5 }];
const base = { product_id: 7, amount: 3, qu_id: 3, price: 2, last_price_total: 6 };

describe("displayAmount (Blade row computation)", () => {
  it("converts the stock amount to the item unit", () => {
    expect(displayAmount(base, 2, conversions, false)).toEqual({
      amount: 1.5,
      last_price_total: 6,
    });
  });
  it("rounds up and recomputes the total with shopping_list_round_up", () => {
    expect(displayAmount(base, 2, conversions, true)).toEqual({ amount: 2, last_price_total: 4 });
  });
  it("keeps note-only items and items without a conversion", () => {
    expect(displayAmount({ ...base, product_id: null }, null, conversions, true).amount).toBe(3);
    expect(displayAmount({ ...base, qu_id: 9 }, 2, conversions, false).amount).toBe(3);
  });
});

describe("status filter", () => {
  const rows = [
    { id: 1, below_min_stock: true, done: 0 },
    { id: 2, below_min_stock: false, done: 1 },
  ];
  it("builds the hidden status text", () => {
    expect(statusText(rows[0]!)).toBe("belowminstockamount xxUNDONExx");
    expect(statusText(rows[1]!)).toBe("xxDONExx");
  });
  it("filters like the legacy status select", () => {
    expect(filterByStatus(rows, "").map((r) => r.id)).toEqual([1, 2]);
    expect(filterByStatus(rows, STATUS_FILTER.belowMinStock).map((r) => r.id)).toEqual([1]);
    expect(filterByStatus(rows, STATUS_FILTER.done).map((r) => r.id)).toEqual([2]);
    expect(filterByStatus(rows, STATUS_FILTER.undone).map((r) => r.id)).toEqual([1]);
  });
});

describe("helpers", () => {
  it("builds the purchase URL of the stock-add workflow", () => {
    expect(purchaseUrl({ id: 5, product_id: 4, amount: 2, qu_id: 3 }, "/shoppinglist?list=1")).toBe(
      "/purchase?flow=shoppinglistitemtostock&product=4&amount=2&listitemid=5&quId=3&returnto=%2Fshoppinglist%3Flist%3D1",
    );
  });
  it("orders like COLLATE NOCASE with NULL first", () => {
    expect(["b", null, "A"].sort(compareNoCase)).toEqual([null, "A", "b"]);
  });
});
