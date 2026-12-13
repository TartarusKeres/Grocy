import { describe, expect, it } from "vitest";

import { buildItems } from "./rows";
import { accentNeutralise, compareValues, matchesSearch, parseSearchTerms } from "./search";

describe("search", () => {
  it("neutralises accents like extensions.js", () => {
    expect(accentNeutralise("Crème brûlée")).toBe("Creme brulee");
  });

  it("splits smart-search terms and keeps quoted phrases", () => {
    expect(parseSearchTerms('  Milk "Fresh Crème"  2 ')).toEqual(["milk", "fresh creme", "2"]);
    expect(parseSearchTerms("   ")).toEqual([]);
  });

  it("requires every term to match", () => {
    expect(matchesSearch("milk\u0001fridge", ["milk", "fri"])).toBe(true);
    expect(matchesSearch("milk\u0001fridge", ["milk", "pantry"])).toBe(false);
  });
});

describe("compareValues", () => {
  const sorted = (values: Parameters<typeof compareValues>[0][]) => [...values].sort(compareValues);

  it("puts empty values first", () => {
    expect(sorted(["b", null, "", "a"])).toEqual([null, "", "a", "b"]);
    expect(compareValues(undefined, "a")).toBeLessThan(0);
    expect(compareValues(null, "")).toBe(0);
  });

  it("compares numbers numerically and text naturally, ignoring case and accents", () => {
    expect(sorted([10, 2, 1.5])).toEqual([1.5, 2, 10]);
    expect(sorted(["item 10", "Item 2", "éclair", "Apple"])).toEqual([
      "Apple",
      "éclair",
      "Item 2",
      "item 10",
    ]);
  });
});

describe("buildItems", () => {
  const rows = [
    { name: "a", loc: "Pantry" },
    { name: "b", loc: "Fridge" },
    { name: "c", loc: "Pantry" },
    { name: "d", loc: "" },
  ];

  it("returns plain rows without grouping", () => {
    expect(buildItems(rows, null, new Set()).map((item) => item.kind)).toEqual([
      "row",
      "row",
      "row",
      "row",
    ]);
  });

  it("orders groups ascending, keeps the row order within a group and counts rows", () => {
    const items = buildItems(rows, (row) => row.loc, new Set());
    expect(
      items.map((item) =>
        item.kind === "group" ? `[${item.label}:${item.count}]` : item.row.name,
      ),
    ).toEqual(["[:1]", "d", "[Fridge:1]", "b", "[Pantry:2]", "a", "c"]);
  });

  it("omits the rows of collapsed groups but keeps their header", () => {
    const items = buildItems(rows, (row) => row.loc, new Set(["Pantry"]));
    expect(items.at(-1)).toMatchObject({
      kind: "group",
      label: "Pantry",
      collapsed: true,
      count: 2,
    });
  });
});
