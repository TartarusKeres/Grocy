// Owner WP: P5-08
import { describe, expect, it } from "vitest";

import { DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

import {
  defaultPriceType,
  isDueEarlierThanNext,
  postedUnitPrice,
  prefillDueDate,
  prefillPrice,
  priceHint,
  settingBool,
  successMessage,
  unitPriceLabel,
} from "./logic";

const today = new Date(2026, 11, 13, 10, 0, 0);

describe("postedUnitPrice", () => {
  const base = { factor: 1, displayAmount: 2, tareWeight: null, decimals: 2 } as const;

  it("posts the unit price per stock unit", () => {
    expect(postedUnitPrice({ ...base, price: 1.5, priceType: "unit-price" })).toBe(1.5);
    // 1 stock unit (Pack) = 6 Pieces: a price per Piece times 6.
    expect(postedUnitPrice({ ...base, price: 0.25, priceType: "unit-price", factor: 6 })).toBe(1.5);
  });

  it("divides a total price by the amount", () => {
    expect(postedUnitPrice({ ...base, price: 3, priceType: "total-price" })).toBe(1.5);
    expect(
      postedUnitPrice({ ...base, price: 10, priceType: "total-price", displayAmount: 3 }),
    ).toBe(3.33);
  });

  it("subtracts the tare weight for a total price", () => {
    expect(
      postedUnitPrice({
        ...base,
        price: 10,
        priceType: "total-price",
        displayAmount: 700,
        tareWeight: 200,
      }),
    ).toBe(0.02);
  });

  it("posts 0 without a price", () => {
    expect(postedUnitPrice({ ...base, price: null, priceType: "unit-price" })).toBe(0);
    expect(
      postedUnitPrice({ ...base, price: null, priceType: "total-price", displayAmount: 0 }),
    ).toBe(0);
  });
});

describe("prefillPrice", () => {
  it("shows the last price per selected unit, empty for none or 0", () => {
    expect(prefillPrice(1.93, 1, 2)).toBe(1.93);
    expect(prefillPrice(6, 6, 2)).toBe(1);
    expect(prefillPrice(0, 1, 2)).toBeNull();
    expect(prefillPrice(null, 1, 2)).toBeNull();
  });
});

describe("priceHint", () => {
  const base = {
    price: 3,
    factor: 1,
    displayAmount: 2,
    tareWeight: null,
    amount: 2,
    isStockUnit: true,
    stockUnitName: "Pack",
    formatOptions: DEFAULT_FORMAT_OPTIONS,
  } as const;

  it("is hidden for a unit price in the stock unit", () => {
    expect(priceHint({ ...base, priceType: "unit-price" })).toBeNull();
  });

  it("shows the price per stock unit for a total price", () => {
    expect(priceHint({ ...base, priceType: "total-price" })).toBe("means $1.50 per Pack");
  });

  it("shows the price per stock unit for another unit", () => {
    expect(
      priceHint({ ...base, priceType: "unit-price", isStockUnit: false, factor: 6, price: 0.5 }),
    ).toBe("means $3.00 per Pack");
  });

  it("is hidden without price or amount", () => {
    expect(priceHint({ ...base, priceType: "total-price", price: null })).toBeNull();
    expect(priceHint({ ...base, priceType: "total-price", amount: 0 })).toBeNull();
  });
});

describe("prefillDueDate", () => {
  const input = { isFreezer: false, freezing: true, current: "", today } as const;

  it("adds the default due days when no date is set", () => {
    expect(prefillDueDate({ ...input, product: { default_best_before_days: 5 } })).toBe(
      "2026-12-18",
    );
  });

  it("uses Never overdue for -1 and keeps nothing for 0", () => {
    expect(prefillDueDate({ ...input, product: { default_best_before_days: -1 } })).toBe(
      "2999-12-31",
    );
    expect(prefillDueDate({ ...input, product: { default_best_before_days: 0 } })).toBeNull();
  });

  it("keeps a date the user entered", () => {
    expect(
      prefillDueDate({ ...input, current: "2027-01-01", product: { default_best_before_days: 5 } }),
    ).toBeNull();
  });

  it("uses the freezer days in a freezer, replacing the product default", () => {
    const product = { default_best_before_days: 5, default_best_before_days_after_freezing: 60 };
    expect(prefillDueDate({ ...input, isFreezer: true, product })).toBe("2027-02-11");
    expect(prefillDueDate({ ...input, isFreezer: true, current: "2026-12-18", product })).toBe(
      "2027-02-11",
    );
    expect(
      prefillDueDate({
        ...input,
        isFreezer: true,
        freezing: false,
        current: "2026-12-18",
        product,
      }),
    ).toBeNull();
  });
});

describe("small helpers", () => {
  it("maps the default purchase price type", () => {
    expect(defaultPriceType(1)).toBeNull();
    expect(defaultPriceType(2)).toBe("unit-price");
    expect(defaultPriceType(3)).toBe("total-price");
  });

  it("labels the unit price radio", () => {
    expect(unitPriceLabel(null)).toBe("Unit price");
    expect(unitPriceLabel("Pack")).toBe("Pack price");
  });

  it("compares due dates by day", () => {
    expect(isDueEarlierThanNext("2026-12-14", "2026-12-20")).toBe(true);
    expect(isDueEarlierThanNext("2026-12-20", "2026-12-20")).toBe(false);
    expect(isDueEarlierThanNext("2026-12-14", null)).toBe(false);
  });

  it("reads boolean settings like legacy BoolVal", () => {
    expect(settingBool("1")).toBe(true);
    expect(settingBool(true)).toBe(true);
    expect(settingBool("0")).toBe(false);
    expect(settingBool(null)).toBe(false);
  });
});

describe("successMessage", () => {
  const stockUnit = { name: "Pack", name_plural: "Packs" };

  it("names amount, unit and product", () => {
    expect(
      successMessage({
        amount: 2,
        productName: "Milk",
        stockUnit,
        tare: null,
        formatOptions: DEFAULT_FORMAT_OPTIONS,
      }),
    ).toBe("Added 2 Packs of Milk to stock");
    expect(
      successMessage({
        amount: 1,
        productName: "Milk",
        stockUnit,
        tare: null,
        formatOptions: DEFAULT_FORMAT_OPTIONS,
      }),
    ).toBe("Added 1 Pack of Milk to stock");
  });

  it("shows the net amount for tare weight products", () => {
    expect(
      successMessage({
        amount: 700,
        productName: "Flour",
        stockUnit: { name: "Gram", name_plural: "Grams" },
        tare: { stockAmount: 300, tareWeight: 200 },
        formatOptions: DEFAULT_FORMAT_OPTIONS,
      }),
    ).toBe("Added 200 Grams of Flour to stock");
  });
});
