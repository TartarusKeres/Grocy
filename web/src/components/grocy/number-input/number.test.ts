import { describe, expect, it } from "vitest";

import {
  applyAutoDecimalSeparator,
  decimalsForKind,
  formatNumberText,
  hasAtMostDecimals,
  numberValidationMessage,
  parseNumberText,
  stepForDecimals,
  stepValue,
  validateNumber,
} from "./number";
import { zNumber } from "./schema";

describe("number input logic", () => {
  it("reads decimals from the user settings", () => {
    expect(decimalsForKind("amount", {})).toBe(4);
    expect(decimalsForKind("price", {})).toBe(2);
    expect(decimalsForKind("generic", { stock_decimal_places_amounts: 3 })).toBe(0);
    expect(decimalsForKind("amount", { stock_decimal_places_amounts: "3" })).toBe(3);
    expect(decimalsForKind("price", { stock_decimal_places_prices_input: 5 })).toBe(5);
    expect(decimalsForKind("price", { stock_decimal_places_prices_input: "x" })).toBe(2);
  });

  it("renders the legacy step", () => {
    expect(stepForDecimals(0)).toBe(1);
    expect(stepForDecimals(1)).toBe(0.1);
    expect(stepForDecimals(4)).toBe(0.0001);
  });

  it.each([
    ["", null],
    ["  ", null],
    ["12", 12],
    ["1.5", 1.5],
    ["1,5", 1.5],
    [".5", 0.5],
    ["-2", -2],
    ["1e3", 1000],
    ["abc", Number.NaN],
    ["1.2.3", Number.NaN],
    ["1,000.5", Number.NaN],
  ])("parses %j", (text, expected) => {
    expect(parseNumberText(text)).toEqual(expected);
  });

  it("checks decimal places without float noise", () => {
    expect(hasAtMostDecimals(0.1 + 0.2, 1)).toBe(true);
    expect(hasAtMostDecimals(1.25, 1)).toBe(false);
    expect(hasAtMostDecimals(3, 0)).toBe(true);
    expect(hasAtMostDecimals(Number.NaN, 2)).toBe(false);
  });

  it("formats input text like RefreshLocaleNumberInput", () => {
    expect(formatNumberText(1.5, 2, "price")).toBe("1.50");
    expect(formatNumberText(1234.5, 2, "price")).toBe("1234.50");
    expect(formatNumberText(1.5, 4, "amount")).toBe("1.5");
    expect(formatNumberText(2, 0, "generic")).toBe("2");
    expect(formatNumberText(1.234, 2, "amount")).toBe("1.234");
    expect(formatNumberText(null, 2, "price")).toBe("");
  });

  it("ports the auto decimal separator for prices", () => {
    expect(applyAutoDecimalSeparator("1234", 2)).toBe(12.34);
    expect(applyAutoDecimalSeparator("5", 2)).toBe(0.05);
    expect(applyAutoDecimalSeparator("50", 2)).toBe(0.5);
    expect(applyAutoDecimalSeparator("12.3", 2)).toBeNull();
    expect(applyAutoDecimalSeparator("12,3", 2)).toBeNull();
    expect(applyAutoDecimalSeparator("", 2)).toBeNull();
    expect(applyAutoDecimalSeparator("12", 0)).toBeNull();
  });

  it("steps like the legacy buttons", () => {
    expect(stepValue(null, 1)).toBe(1);
    expect(stepValue(null, -1)).toBe(0);
    expect(stepValue(2.3, -1)).toBe(1.3);
    expect(stepValue(0, -1)).toBe(-1);
  });

  it("builds the legacy messages", () => {
    expect(numberValidationMessage({ min: 0, decimals: 2 })).toBe(
      "This cannot be lower than 0 and needs to be a valid number with max. 2 decimal places",
    );
    expect(numberValidationMessage({ min: 1, max: 1000, decimals: 0 })).toBe(
      "This must between 1 and 1,000 and needs to be a valid number with max. 0 decimal places",
    );
    expect(numberValidationMessage({ min: 0, notEqual: 0, decimals: 4 })).toBe(
      "This cannot be lower than 0 or equal 0 and needs to be a valid number with max. 4 decimal places",
    );
    expect(numberValidationMessage({ min: 0, max: 5, notEqual: 1, decimals: 2 })).toBe(
      "This must be between 0 and 5, cannot equal 1.00 and needs to be a valid number with max. 2 decimal places",
    );
  });

  it("validates like the numberpicker", () => {
    const rules = { min: 0, max: 10, decimals: 2, notEqual: 3 };
    expect(validateNumber(5, rules)).toBeNull();
    expect(validateNumber(10, rules)).toBeNull();
    expect(validateNumber(-1, rules)).not.toBeNull();
    expect(validateNumber(11, rules)).not.toBeNull();
    expect(validateNumber(3, rules)).not.toBeNull();
    expect(validateNumber(1.234, rules)).not.toBeNull();
    expect(validateNumber(Number.NaN, rules)).not.toBeNull();
    expect(validateNumber(null, rules)).not.toBeNull();
    expect(validateNumber(null, { ...rules, required: false })).toBeNull();
  });

  it("offers a zod schema with the same rules", () => {
    const schema = zNumber({ min: 1, decimals: 0 });
    expect(schema.safeParse(2).success).toBe(true);
    const bad = schema.safeParse(0.5);
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.message).toContain("This cannot be lower than 1");
    expect(schema.safeParse("2").success).toBe(false);
  });
});
