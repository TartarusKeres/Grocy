import { describe, expect, it } from "vitest";
import { compareJson, numbersEqual } from "./compare.ts";

describe("compareJson", () => {
  it("ignores object key order", () => {
    expect(compareJson({ a: 1, b: 2 }, { b: 2, a: 1 })).toEqual([]);
  });

  it("compares numbers numerically with a tolerance", () => {
    expect(compareJson(1.0, 1)).toEqual([]);
    expect(numbersEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(numbersEqual(1000000.0000001, 1000000)).toBe(true);
    expect(compareJson(1, 1.001)).toHaveLength(1);
  });

  it("keeps types strict: a numeric string is not a number, null is not missing", () => {
    expect(compareJson({ id: "3" }, { id: 3 })).toEqual([
      { path: "$.id", kind: "type", expected: "3", actual: 3 },
    ]);
    expect(compareJson({ a: null }, {})).toEqual([
      { path: "$.a", kind: "missing", expected: null },
    ]);
    expect(compareJson({}, { a: null })).toEqual([{ path: "$.a", kind: "extra", actual: null }]);
  });

  it("treats array order as significant by default", () => {
    const diffs = compareJson([1, 2], [2, 1]);
    expect(diffs.map((d) => d.path)).toEqual(["$[0]", "$[1]"]);
    expect(compareJson([1], [1, 2])).toEqual([
      expect.objectContaining({ kind: "length" }),
      { path: "$[1]", kind: "extra", actual: 2 },
    ]);
  });

  it("compares arrays as multisets when unordered", () => {
    expect(
      compareJson([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 1 }], { unordered: true }),
    ).toEqual([]);
    expect(compareJson([1, 1, 2], [1, 2, 2], { unordered: true }).map((d) => d.kind)).toEqual([
      "unmatched",
      "extra",
    ]);
  });

  it("applies unordered only to the given paths", () => {
    const e = { a: [1, 2], b: [1, 2] };
    const a = { a: [2, 1], b: [2, 1] };
    expect(compareJson(e, a, { unordered: ["$.a"] }).map((d) => d.path)).toEqual([
      "$.b[0]",
      "$.b[1]",
    ]);
  });

  it("prefixes paths", () => {
    expect(compareJson({ a: 1 }, { a: 2 }, {}, "steps[0].body")[0]?.path).toBe("steps[0].body.a");
  });
});
