// Owner WP: P5-06
import { describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { loadProductFormData, parseProductId } from "./load";

const fx = setupFixtureDatabase("edge");

describe("loadProductFormData (StockController::ProductEditForm)", () => {
  it("parses the route argument", () => {
    expect(parseProductId("new")).toBe("new");
    expect(parseProductId("12")).toBe(12);
    expect(parseProductId("abc")).toBeNull();
    expect(parseProductId("")).toBeNull();
  });

  it("returns null for a missing product", async () => {
    expect(await loadProductFormData(fx.context(), 9999)).toBeNull();
  });

  it("loads the edit mode of a product with barcodes and conversions", async () => {
    const data = await loadProductFormData(fx.context(), 10);
    expect(data).not.toBeNull();
    const d = data!;
    expect(d.product).toMatchObject({ id: 10, name: "Beer", qu_id_stock: 8 });
    expect(d.barcodes.map((b) => b.product_id)).toEqual([10, 10]);
    const barcodes = d.barcodes.map((b) => b.barcode);
    expect(barcodes).toEqual([...barcodes].sort());
    expect(d.conversions.map((c) => c.id)).toEqual([13, 14, 15, 16, 17, 18]);
    expect(d.isParentOfOthers).toBe(false);
    // Parent candidates: active, without a parent, not the product itself.
    const parents = d.parentProducts.map((p) => p.id);
    expect(parents).not.toContain(10);
    expect(parents).not.toContain(3); // has a parent
    expect(parents).not.toContain(19); // inactive
    expect(
      d.parentProducts.find((p) => p.id === 2)?.cumulate_min_stock_amount_of_sub_products,
    ).toBe(1);
    // Active rows only, ordered by name (NOCASE).
    const names = d.locations.map((l) => l.name.toLowerCase());
    expect(names).toEqual([...names].sort());
  });

  it("flags a product that is the parent of others", async () => {
    const data = await loadProductFormData(fx.context(), 2);
    expect(data?.isParentOfOthers).toBe(true);
  });

  it("offers every unit (inactive too) for a product without stock journal", async () => {
    const data = await loadProductFormData(fx.context(), 20);
    const all = await createRepository(fx.context()).count("quantity_units");
    expect(data?.selectableQuantityUnits).toHaveLength(all);
    expect(data?.quantityUnits.length).toBeLessThanOrEqual(all);
  });

  it("loads the create mode with the presets", async () => {
    const data = await loadProductFormData(fx.context(), "new");
    expect(data?.product).toBeNull();
    expect(data?.barcodes).toEqual([]);
    expect(data?.presets).toMatchObject({ location_id: -1, qu_id: -1, default_due_days: 0 });
    expect(data?.flags.stock).toBe(true);
    expect(data?.parentProducts.every((p) => p.id !== 19)).toBe(true);
  });
});
