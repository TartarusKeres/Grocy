import { describe, expect, it } from "vitest";

import {
  createFormatter,
  DEFAULT_FORMAT_OPTIONS,
  formatCurrency,
  formatCurrencyInput,
  formatEnergy,
  formatGenericNumber,
  formatGenericNumberInput,
  formatQuantityAmount,
  formatQuantityAmountInput,
} from "@/lib/format";

const opts = { ...DEFAULT_FORMAT_OPTIONS, currency: "EUR", decimalPlacesAmounts: 2 };

describe("number formatting", () => {
  it("formats quantity amounts with the configured decimals", () => {
    expect(formatQuantityAmount(1234.56789)).toBe("1,234.5679");
    expect(formatQuantityAmount("2.5", opts)).toBe("2.5");
    expect(formatQuantityAmount(3, opts)).toBe("3");
    expect(formatQuantityAmountInput(1234.567, opts)).toBe("1234.57");
  });

  it("formats currency", () => {
    expect(formatCurrency(1234.5)).toBe("$1,234.50");
    expect(formatCurrency(1.5, opts)).toBe("€1.50");
    expect(formatCurrency(1, { ...opts, currency: "nope" })).toBe("1.00 nope");
    expect(formatCurrencyInput(1.5)).toBe("1.50");
  });

  it("formats generic numbers and energy", () => {
    expect(formatGenericNumber(1234.6)).toBe("1,235");
    expect(formatGenericNumberInput(1234.567)).toBe("1234.57");
    expect(formatEnergy(250)).toBe("250 kcal");
  });

  it("keeps empty and non-numeric values", () => {
    expect(formatQuantityAmount(null)).toBe("");
    expect(formatQuantityAmount("")).toBe("");
    expect(formatEnergy(undefined)).toBe("");
    expect(formatGenericNumber("abc")).toBe("abc");
  });

  it("binds options with createFormatter", () => {
    const f = createFormatter(opts);
    expect(f.currency(2)).toBe("€2.00");
    expect(f.quantityAmount(1.555)).toBe("1.56");
  });
});
