import { describe, expect, it } from "vitest";

import { __n, __t, phpNumberToString, serverTranslator, sprintf, useT } from "@/i18n";

describe("sprintf", () => {
  it("substitutes sequential, positional and literal placeholders", () => {
    expect(sprintf("%s of %s", "a", "b")).toBe("a of b");
    expect(sprintf("Amount: %1$s; Due on %2$s; Bought on %3$s", 1, "x", "y")).toBe(
      "Amount: 1; Due on x; Bought on y",
    );
    expect(sprintf("%2$s %1$s", "a", "b")).toBe("b a");
    expect(sprintf("100%% %d %.2f", 3.9, 1)).toBe("100% 3 1.00");
  });

  it("renders missing arguments as empty", () => {
    expect(sprintf("x%sy")).toBe("xy");
  });

  it("prints floats like PHP", () => {
    expect(phpNumberToString(0.1 + 0.2)).toBe("0.3");
    expect(phpNumberToString(2)).toBe("2");
    expect(sprintf("%s", 1.5)).toBe("1.5");
  });
});

describe("English translator", () => {
  it("passes msgids through", () => {
    expect(__t("Stock overview")).toBe("Stock overview");
    expect(__t("Removed %s from %s", "Milk", "Fridge")).toBe("Removed Milk from Fridge");
    expect(useT().locale).toBe("en");
  });

  it("chooses the plural form like gettext (n != 1 on abs(n))", () => {
    expect(serverTranslator.__n(1, "%s Product", "%s Products")).toBe("1 Product");
    expect(serverTranslator.__n(0, "%s Product", "%s Products")).toBe("0 Products");
    expect(serverTranslator.__n(1.5, "%s Product", "%s Products")).toBe("1.5 Products");
    expect(serverTranslator.__n(-1, "%s Product", "%s Products")).toBe("-1 Product");
    expect(serverTranslator.__n(2, "Pack", "", true)).toBe("Pack");
    expect(serverTranslator.__n(2, "Pack", "Packs", true)).toBe("Packs");
  });

  it("client __n prints abs(count) with grouping like grocy.js", () => {
    expect(__n(-1, "%s Product", "%s Products")).toBe("1 Product");
    expect(__n(1234.5, "%s Product", "%s Products")).toBe("1,234.5 Products");
  });
});
