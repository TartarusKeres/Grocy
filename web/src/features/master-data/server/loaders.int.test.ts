// Owner WP: P5-04
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import {
  loadDefaultConversions,
  loadQuantityUnits,
  loadResolvedConversions,
  loadSimpleEntityList,
  parseObjectId,
} from "./loaders";

const fx = setupFixtureDatabase("edge");

describe("master data loaders (edge fixture)", () => {
  it("lists active locations by name, all with include_disabled", async () => {
    const active = await loadSimpleEntityList(fx.context(), "locations", false);
    expect(active.map((r) => r.name)).toEqual(["Cellar", "Freezer", "Fridge", "Pantry"]);
    const all = await loadSimpleEntityList(fx.context(), "locations", true);
    expect(all.map((r) => r.name)).toEqual(["Cellar", "Freezer", "Fridge", "Old shed", "Pantry"]);
    expect(all.find((r) => r.name === "Old shed")?.active).toBe(0);
    expect(all.find((r) => r.name === "Freezer")?.is_freezer).toBeTypeOf("number");
  });

  it("counts active products per product group", async () => {
    const groups = await loadSimpleEntityList(fx.context(), "product_groups", false);
    expect(groups.map((g) => [g.name, g.product_count])).toEqual([
      ["Baking", 7],
      ["Dairy", 6],
      ["Drinks", 2],
      ["Meat", 1],
    ]);
  });

  it("lists quantity units like QuantityUnitsList", async () => {
    const active = await loadQuantityUnits(fx.context(), false);
    expect(active).toHaveLength(12);
    expect(active[0]?.name).toBe("Bottle");
    expect((await loadQuantityUnits(fx.context(), true)).map((u) => u.name)).toContain("Old unit");
  });

  it("default conversions skip product_id '' (not NULL in SQL)", async () => {
    // Cup (12): id 7 has product_id NULL, id 11 has product_id ''.
    const rows = await loadDefaultConversions(fx.context(), 12);
    expect(rows.map((r) => r.id)).toEqual([7]);
    expect(rows[0]).toMatchObject({ from_qu_id: 12, to_qu_id: 6, product_id: null });
  });

  it("resolved conversions are filtered by product or product_id IS NULL", async () => {
    expect(await loadResolvedConversions(fx.context(), 10)).toHaveLength(31);
    expect(await loadResolvedConversions(fx.context(), null)).toHaveLength(0);
  });

  it("parses page ids", () => {
    expect(parseObjectId("new")).toBe("new");
    expect(parseObjectId("12")).toBe(12);
    expect(parseObjectId("x")).toBeNull();
    expect(parseObjectId("")).toBeNull();
  });
});
