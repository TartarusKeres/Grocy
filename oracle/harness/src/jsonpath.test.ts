import { describe, expect, it } from "vitest";
import { formatPath, getOne, matchesPath, parsePath, query } from "./jsonpath.ts";

const doc = {
  a: { b: [{ id: 1, x: { id: 9 } }, { id: 2 }] },
  "odd key": true,
  list: [10, 20],
};

describe("jsonpath", () => {
  it("parses the supported syntax", () => {
    expect(parsePath("$.a['b'][0].*..id")).toEqual([
      { kind: "key", key: "a" },
      { kind: "key", key: "b" },
      { kind: "index", index: 0 },
      { kind: "wildcard" },
      { kind: "descendant", key: "id" },
    ]);
    expect(() => parsePath("a.b")).toThrow(/must start/);
    expect(() => parsePath("$[?(@.x)]")).toThrow(/Unsupported/);
  });

  it("selects values", () => {
    expect(getOne(doc, "$.a.b[1].id")).toBe(2);
    expect(getOne(doc, "$['odd key']")).toBe(true);
    expect(getOne(doc, "$.missing")).toBeUndefined();
    expect(query(doc, "$.list[*]").map((m) => m.value)).toEqual([10, 20]);
    expect(query(doc, "$..id").map((m) => m.value)).toEqual([1, 9, 2]);
    expect(getOne([{ id: 5 }], "$[0].id")).toBe(5);
  });

  it("matches concrete paths against patterns", () => {
    expect(matchesPath(["a", "b", 3, "id"], "$.a.b[*].id")).toBe(true);
    expect(matchesPath(["a", "b", 3, "id"], "$..id")).toBe(true);
    expect(matchesPath(["a", "b"], "$..b")).toBe(true);
    expect(matchesPath(["a", "b", 3], "$.a.b")).toBe(false);
    expect(matchesPath([], "$")).toBe(true);
  });

  it("formats paths", () => {
    expect(formatPath(["a", 0, "odd key"])).toBe("$.a[0]['odd key']");
  });
});
