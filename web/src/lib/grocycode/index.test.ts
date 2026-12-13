import { describe, expect, it } from "vitest";

import {
  choreGrocycode,
  formatGrocycode,
  grocycodeIdForType,
  isGrocycode,
  parseGrocycode,
  productGrocycode,
  recipeGrocycode,
  stockEntryGrocycode,
  tryParseGrocycode,
} from "@/lib/grocycode";

describe("parseGrocycode", () => {
  it.each([
    ["grcy:p:1", { type: "p", id: "1", extra: [] }],
    ["grcy:p:12:6968d6c0021e7", { type: "p", id: "12", extra: ["6968d6c0021e7"] }],
    ["grcy:c:3", { type: "c", id: "3", extra: [] }],
    ["grcy:r:-1", { type: "r", id: "-1", extra: [] }],
    ["grcy:p:1:a:b", { type: "p", id: "1", extra: ["a", "b"] }],
    // legacy quirks: missing id reads as '' (PHP null), empty extra fields are kept
    ["grcy:p", { type: "p", id: "", extra: [] }],
    ["grcy:p:", { type: "p", id: "", extra: [] }],
    ["grcy:p:1:", { type: "p", id: "1", extra: [""] }],
  ])("parses %s", (code, expected) => {
    expect(parseGrocycode(code)).toEqual({ ok: true, grocycode: expected });
    expect(isGrocycode(code)).toBe(true);
  });

  it.each([
    ["", "not-grocycode"],
    ["4006381333931", "not-grocycode"],
    ["GRCY:p:1", "not-grocycode"],
    ["grcyx:p:1", "not-grocycode"],
    [" grcy:p:1", "not-grocycode"],
    ["grcy", "unknown-type"],
    ["grcy:x:1", "unknown-type"],
    ["grcy:P:1", "unknown-type"],
    ["grcy::1", "unknown-type"],
  ])("rejects %s (%s)", (code, error) => {
    const result = parseGrocycode(code);
    expect(result.ok).toBe(false);
    expect(result.ok ? null : result.error).toBe(error);
    expect(isGrocycode(code)).toBe(false);
    expect(tryParseGrocycode(code)).toBeNull();
  });

  it("parses battery codes as unsupported (ADR-011)", () => {
    expect(parseGrocycode("grcy:b:1")).toEqual({ ok: false, error: "unsupported-type", type: "b" });
    expect(isGrocycode("grcy:b:1")).toBe(false);
  });
});

describe("formatting", () => {
  it("joins the parts like Grocycode::__toString", () => {
    expect(formatGrocycode("p", 5)).toBe("grcy:p:5");
    expect(formatGrocycode("p", 5, ["abc", 7])).toBe("grcy:p:5:abc:7");
    expect(productGrocycode(1)).toBe("grcy:p:1");
    expect(stockEntryGrocycode({ product_id: 2, stock_id: "6968d6c0021e7" })).toBe(
      "grcy:p:2:6968d6c0021e7",
    );
    expect(choreGrocycode(3)).toBe("grcy:c:3");
    expect(recipeGrocycode("4")).toBe("grcy:r:4");
  });

  it("round-trips", () => {
    for (const code of ["grcy:p:1", "grcy:p:1:x", "grcy:c:9", "grcy:r:2:a:b"]) {
      const gc = tryParseGrocycode(code)!;
      expect(formatGrocycode(gc.type, gc.id, gc.extra)).toBe(code);
    }
  });
});

describe("grocycodeIdForType (pickers)", () => {
  it("selects only codes of the picker's type", () => {
    expect(grocycodeIdForType("grcy:p:7:abc", "p")).toBe("7");
    expect(grocycodeIdForType("grcy:r:7", "p")).toBeNull();
    expect(grocycodeIdForType("grcy:r:7", "r")).toBe("7");
    expect(grocycodeIdForType("grcy:c:2", "c")).toBe("2");
    expect(grocycodeIdForType("grcy:b:2", "c")).toBeNull();
    expect(grocycodeIdForType("4006381333931", "p")).toBeNull();
  });
});
