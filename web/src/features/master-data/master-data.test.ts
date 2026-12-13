// Owner WP: P5-04
import { describe, expect, it } from "vitest";

import { conversionSentence, defaultMinAmount } from "./components/qu-conversion-form";
import { pluralTestResult } from "./components/qu-plural-testing";
import { byNameNoCase, effectiveSearch } from "./entities";

describe("master data helpers", () => {
  it("search value 'all' clears the filter (legacy quirk)", () => {
    expect(effectiveSearch("all")).toBe("");
    expect(effectiveSearch("ALL ")).toBe("");
    expect(effectiveSearch("fridge")).toBe("fridge");
  });

  it("orders names case-insensitively", () => {
    const names = [{ name: "pantry" }, { name: "Fridge" }, { name: "cellar" }];
    expect(names.sort(byNameNoCase).map((n) => n.name)).toEqual(["cellar", "Fridge", "pantry"]);
  });

  it("DEFAULT_MIN_AMOUNT follows the amount decimals", () => {
    expect(defaultMinAmount(0)).toBe(1);
    expect(defaultMinAmount(4)).toBe(0.0001);
  });

  it("builds the conversion sentences with plural forms", () => {
    const pack = { name: "Pack", name_plural: "Packs" };
    const piece = { name: "Piece", name_plural: "Pieces" };
    expect(conversionSentence(pack, piece, 10, 4)).toBe(
      "This means 1 Pack is the same as 10 Pieces",
    );
    expect(conversionSentence(piece, pack, 0.1, 4)).toBe(
      "This means 1 Piece is the same as 0.1 Packs",
    );
    expect(conversionSentence(pack, piece, 1, 4)).toBe("This means 1 Pack is the same as 1 Piece");
  });

  it("plural testing result", () => {
    const unit = { name: "Glass", name_plural: "Glasses" };
    expect(pluralTestResult(unit, 1)).toBe("Glass");
    expect(pluralTestResult(unit, 2)).toBe("Glasses");
    expect(pluralTestResult({ name: "Gram", name_plural: null }, 5)).toBe("Gram");
    expect(pluralTestResult(undefined, 2)).toBe("");
    expect(pluralTestResult(unit, null)).toBe("");
  });
});
