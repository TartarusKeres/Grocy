// Owner WP: P4-06
import { describe, expect, it } from "vitest";

import {
  anyQuOptions,
  buildQuOptions,
  conversionHint,
  defaultMinAmount,
  tareWeightLimits,
  toDestinationAmount,
  toDisplayAmount,
  type ResolvedConversion,
} from "./conversions";

// Product 1 of the `edge` fixture (stock unit Milliliter = 6).
const row = (from: number, to: number, toName: string, factor: number, product = 1) =>
  ({
    product_id: product,
    from_qu_id: from,
    to_qu_id: to,
    to_qu_name: toName,
    to_qu_name_plural: `${toName}s`,
    factor,
  }) satisfies ResolvedConversion;

const edge: ResolvedConversion[] = [
  row(6, 6, "Milliliter", 1),
  row(6, 7, "Liter", 0.001),
  row(6, 12, "Cup", 0.0042267570629110525),
  row(7, 6, "Milliliter", 1000),
  row(7, 12, "Cup", 4.2267570629110525),
  row(12, 6, "Milliliter", 236.588),
  row(12, 7, "Liter", 0.236588),
  row(6, 7, "Liter", 0.002, 2),
];

describe("buildQuOptions", () => {
  it("offers the units convertible from the destination, one per unit, in row order", () => {
    expect(buildQuOptions(edge, 1, 6)).toEqual([
      { id: 6, name: "Milliliter", namePlural: "Milliliters", factor: 1 },
      { id: 7, name: "Liter", namePlural: "Liters", factor: 0.001 },
      { id: 12, name: "Cup", namePlural: "Cups", factor: 0.0042267570629110525 },
    ]);
  });

  it("forces factor 1 for the destination unit and ignores other products", () => {
    const options = buildQuOptions(edge, 1, 7);
    expect(options.map((o) => [o.id, o.factor])).toEqual([
      [7, 1],
      [6, 1000],
      [12, 4.2267570629110525],
    ]);
    expect(buildQuOptions(edge, 3, 6)).toEqual([]);
  });

  it("falls back to the singular name and parses string factors", () => {
    const options = buildQuOptions(
      [{ ...row(2, 3, "Pack", 0), to_qu_name_plural: null, factor: "6" }],
      1,
      2,
    );
    expect(options).toEqual([{ id: 3, name: "Pack", namePlural: "Pack", factor: 6 }]);
  });
});

describe("amounts", () => {
  it("defaultMinAmount follows the decimal places like DEFAULT_MIN_AMOUNT", () => {
    expect(defaultMinAmount(0)).toBe(1);
    expect(defaultMinAmount(1)).toBe(0.1);
    expect(defaultMinAmount(4)).toBe(0.0001);
  });

  it("converts the display amount to the destination unit, rounded to max(decimals, 1)", () => {
    expect(toDestinationAmount(2, 0.001, 4)).toBe(2000);
    expect(toDestinationAmount(1, 0.0042267570629110525, 4)).toBe(236.588);
    expect(toDestinationAmount(1, 3, 0)).toBe(0.3);
    expect(toDestinationAmount(null, 1, 4)).toBeNull();
    expect(toDestinationAmount(Number.NaN, 1, 4)).toBeNull();
    expect(toDestinationAmount(1, null, 4)).toBeNull();
  });

  it("converts a destination amount for display", () => {
    expect(toDisplayAmount(500, 0.001, 4)).toBe(0.5);
    expect(toDisplayAmount(null, 0.001, 4)).toBeNull();
  });

  it("anyQuOptions offers every unit without conversion", () => {
    expect(anyQuOptions([{ id: 2, name: "Piece", name_plural: "Pieces" }])).toEqual([
      { id: 2, name: "Piece", namePlural: "Pieces", factor: 1 },
    ]);
  });
});

describe("conversionHint", () => {
  const ml = { name: "Milliliter", namePlural: "Milliliters" };
  const liter = { id: 7, name: "Liter", namePlural: "Liters", factor: 0.001 };

  it("says what the amount equals in the destination unit", () => {
    expect(conversionHint(2, liter, ml, 4)).toBe("This equals 2,000 Milliliters");
    expect(conversionHint(0.001, liter, ml, 4)).toBe("This equals 1 Milliliter");
  });

  it("is hidden for the destination unit, no amount, no unit or any-unit mode", () => {
    expect(conversionHint(2, { ...liter, name: "Milliliter" }, ml, 4)).toBeNull();
    expect(conversionHint(0, liter, ml, 4)).toBeNull();
    expect(conversionHint(null, liter, ml, 4)).toBeNull();
    expect(conversionHint(2, null, ml, 4)).toBeNull();
    expect(conversionHint(2, liter, ml, 4, true)).toBeNull();
  });
});

describe("tareWeightLimits", () => {
  it("matches the legacy purchase, consume and inventory pages", () => {
    expect(tareWeightLimits("purchase", 300, 150, 2)).toEqual({ min: 450, max: null });
    expect(tareWeightLimits("consume", 300, 150, 2)).toEqual({ min: 300, max: 450 });
    expect(tareWeightLimits("inventory", 300, 150, 2)).toEqual({ min: 300, max: null });
  });
});
