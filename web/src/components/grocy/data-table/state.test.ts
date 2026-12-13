import { describe, expect, it } from "vitest";

import {
  parseLayout,
  parseRowGroup,
  reconcileLayout,
  serializeLayout,
  serializeRowGroup,
  type DataTableLayout,
} from "./state";

const layout: DataTableLayout = {
  order: ["name", "location", "amount"],
  hidden: ["amount"],
  sort: [{ id: "name", desc: false }],
};

describe("layout setting", () => {
  it("round-trips the new format", () => {
    expect(parseLayout(serializeLayout(layout))).toEqual(layout);
  });

  it("ignores legacy DataTables state and broken values", () => {
    const legacy = JSON.stringify({
      time: 1700000000000,
      start: 0,
      length: 10,
      order: [[1, "asc"]],
      search: { search: "" },
      columns: [{ visible: true }],
      ColReorder: [0, 1, 2],
    });
    expect(parseLayout(legacy)).toBeNull();
    expect(parseLayout("{not json")).toBeNull();
    expect(parseLayout(null)).toBeNull();
    expect(parseLayout(5)).toBeNull();
    expect(parseLayout('{"v":1,"order":[1],"hidden":[],"sort":[]}')).toBeNull();
    expect(parseLayout('{"v":1,"order":[],"hidden":[],"sort":[{"id":"x"}]}')).toBeNull();
  });
});

describe("row group setting", () => {
  it("round-trips a column and None", () => {
    expect(parseRowGroup(serializeRowGroup("location"))).toBe("location");
    expect(parseRowGroup(serializeRowGroup(null))).toBeNull();
  });

  it("ignores the legacy format", () => {
    expect(parseRowGroup('{"enable":true,"dataSrc":"3"}')).toBeUndefined();
    expect(parseRowGroup('{"enable":false}')).toBeUndefined();
    expect(parseRowGroup("")).toBeUndefined();
  });
});

describe("reconcileLayout", () => {
  const defaults: DataTableLayout = {
    order: ["name", "location", "amount", "price"],
    hidden: ["price"],
    sort: [],
  };
  const known = defaults.order;

  it("uses the defaults when nothing is stored", () => {
    expect(reconcileLayout(null, defaults, known, known)).toBe(defaults);
  });

  it("drops unknown ids and inserts new columns at their default place", () => {
    const stored: DataTableLayout = {
      order: ["amount", "gone", "name"],
      hidden: ["gone", "name"],
      sort: [
        { id: "gone", desc: true },
        { id: "amount", desc: true },
      ],
    };
    expect(reconcileLayout(stored, defaults, known, ["name", "amount"])).toEqual({
      // New columns follow their default predecessor: location after name, price after amount.
      order: ["amount", "price", "name", "location"],
      hidden: ["name", "price"],
      sort: [{ id: "amount", desc: true }],
    });
  });
});
