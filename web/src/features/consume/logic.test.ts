// Owner WP: P5-09
import { describe, expect, it } from "vitest";

import { DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

import {
  amountLimits,
  canMarkOpened,
  consumeBody,
  defaultLocationOf,
  entriesAtLocation,
  locationOptions,
  openBody,
  openedMessage,
  removedMessage,
  stockEntryLabel,
} from "./logic";
import type { ConsumeFormValues, StockEntryRow } from "./types";

const entry = (over: Partial<StockEntryRow>): StockEntryRow => ({
  id: 1,
  product_id: 1,
  location_id: 1,
  stock_id: "s1",
  amount: 1,
  best_before_date: "2026-12-20",
  purchased_date: "2026-12-01",
  open: 0,
  note: null,
  ...over,
});

const values = (over: Partial<ConsumeFormValues> = {}): ConsumeFormValues => ({
  product_id: 4,
  display_amount: 2,
  qu_id: 3,
  amount: 2,
  location_id: 5,
  consume_exact_amount: false,
  spoiled: false,
  use_specific_stock_entry: false,
  specific_stock_entry: null,
  recipe_id: null,
  ...over,
});

describe("locationOptions", () => {
  const rows = [
    { location_id: 2, location_name: "Fridge", amount: 1 },
    { location_id: 5, location_name: "Pantry", amount: 2 },
    { location_id: 5, location_name: "Pantry", amount: 1 },
  ];
  it("marks the default location and selects it when it has stock", () => {
    const r = locationOptions(rows, 5);
    expect(r.options).toEqual([
      { value: 2, label: "Fridge" },
      { value: 5, label: "Pantry (Default location)" },
    ]);
    expect(r.selected).toBe(5);
  });
  it("falls back to the first stock location", () => {
    expect(locationOptions(rows, 9).selected).toBe(2);
    expect(locationOptions([], 9)).toEqual({ options: [], selected: null });
  });
  it("default location: default consume location first", () => {
    expect(defaultLocationOf(3, 1)).toBe(3);
    expect(defaultLocationOf(null, 1)).toBe(1);
    expect(defaultLocationOf(0, null)).toBeNull();
  });
});

describe("stock entries", () => {
  it("labels like legacy", () => {
    expect(stockEntryLabel(entry({ amount: 1.5 }))).toBe(
      "Amount: 1.5; Due on 2026-12-20; Bought on 2026-12-01; Not opened",
    );
    expect(stockEntryLabel(entry({ open: 1, note: "half" }))).toBe(
      "Amount: 1; Due on 2026-12-20; Bought on 2026-12-01; Opened half",
    );
  });
  it("sums the entries at the location", () => {
    const r = entriesAtLocation(
      [
        entry({ stock_id: "a", amount: 2 }),
        entry({ stock_id: "b", amount: 1, open: 1 }),
        entry({ stock_id: "c", amount: 4, location_id: 2 }),
      ],
      1,
    );
    expect(r.options.map((o) => o.value)).toEqual(["a", "b"]);
    expect(r.sum).toBe(3);
    expect(r.sumOpened).toBe(1);
    expect(entriesAtLocation([entry({})], null).sum).toBe(0);
    const split = entriesAtLocation([entry({ amount: 1 }), entry({ amount: 2 })], 1);
    expect(split.options).toHaveLength(1);
    expect(split.sum).toBe(3);
  });
});

describe("amountLimits", () => {
  const base = {
    available: 3,
    factor: 2,
    tareWeightHandling: false,
    tareWeight: 0,
    exactAmount: false,
    hasChilds: false,
    decimals: 4,
  };
  it("max = available in the selected unit", () => {
    expect(amountLimits(base)).toEqual({ max: 6 });
  });
  it("tare weight: min tare, max stock + tare; exact amount: normal", () => {
    expect(amountLimits({ ...base, tareWeightHandling: true, tareWeight: 100 })).toEqual({
      min: 100,
      max: 103,
    });
    expect(
      amountLimits({ ...base, tareWeightHandling: true, tareWeight: 100, exactAmount: true }),
    ).toEqual({ max: 6 });
  });
  it("parent products have no maximum", () => {
    expect(amountLimits({ ...base, hasChilds: true }).max).toBeNull();
  });
});

describe("canMarkOpened", () => {
  const base = { amount: 1, sum: 3, sumOpened: 1, tareWeightHandling: false, disableOpen: false };
  it("needs unopened stock for the amount", () => {
    expect(canMarkOpened(base)).toBe(true);
    expect(canMarkOpened({ ...base, amount: 3 })).toBe(false);
    expect(canMarkOpened({ ...base, sumOpened: 3 })).toBe(false);
    expect(canMarkOpened({ ...base, tareWeightHandling: true })).toBe(false);
    expect(canMarkOpened({ ...base, disableOpen: true })).toBe(false);
  });
});

describe("request bodies", () => {
  it("consume", () => {
    expect(consumeBody(values(), { locationTracking: true, recipes: true })).toEqual({
      amount: 2,
      exact_amount: false,
      spoiled: false,
      allow_subproduct_substitution: true,
      location_id: 5,
    });
    expect(
      consumeBody(
        values({
          spoiled: true,
          use_specific_stock_entry: true,
          specific_stock_entry: "x",
          recipe_id: 7,
        }),
        { locationTracking: false, recipes: true },
      ),
    ).toEqual({
      amount: 2,
      exact_amount: false,
      spoiled: true,
      allow_subproduct_substitution: true,
      stock_entry_id: "x",
      recipe_id: 7,
    });
    expect(
      consumeBody(values({ recipe_id: 7 }), { locationTracking: true, recipes: false }),
    ).not.toHaveProperty("recipe_id");
  });
  it("open", () => {
    expect(openBody(values({ use_specific_stock_entry: true, specific_stock_entry: "x" }))).toEqual(
      { amount: 2, allow_subproduct_substitution: true, location_id: 5, stock_entry_id: "x" },
    );
  });
});

describe("toast texts", () => {
  const product = {
    name: "Milk",
    quName: "Pack",
    quNamePlural: "Packs",
    tareWeightHandling: false,
    tareWeight: 0,
    stockAmount: 5,
  };
  it("removed / opened", () => {
    expect(removedMessage(2, false, product, DEFAULT_FORMAT_OPTIONS)).toBe(
      "Removed 2 Packs of Milk from stock",
    );
    expect(openedMessage(1, product, DEFAULT_FORMAT_OPTIONS)).toBe(
      "Marked 1 Pack of Milk as opened",
    );
  });
  it("tare weight: the difference to the weighed container", () => {
    const tare = { ...product, quName: "Gram", quNamePlural: "Grams", tareWeightHandling: true };
    expect(
      removedMessage(
        305,
        false,
        { ...tare, tareWeight: 100, stockAmount: 500 },
        DEFAULT_FORMAT_OPTIONS,
      ),
    ).toBe("Removed 295 Grams of Milk from stock");
    expect(removedMessage(20, true, { ...tare, tareWeight: 100 }, DEFAULT_FORMAT_OPTIONS)).toBe(
      "Removed 20 Grams of Milk from stock",
    );
  });
});
