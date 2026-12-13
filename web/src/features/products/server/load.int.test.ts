// Owner WP: P5-05
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { loadBarcodeFormData, loadProductsList, parsePageId } from "./load";

const fx = setupFixtureDatabase("edge");

const ALL = { includeDisabled: false, status: "all", productGroupId: null } as const;

describe("loadProductsList (StockController::ProductsList, edge fixture)", () => {
  it("lists active products by name, all with include_disabled", async () => {
    const active = await loadProductsList(fx.context(), ALL);
    expect(active.products).toHaveLength(19);
    expect(active.products.slice(0, 4).map((p) => p.name)).toEqual([
      "Beer",
      "Bread",
      "Cheddar",
      "Cheese",
    ]);
    const all = await loadProductsList(fx.context(), { ...ALL, includeDisabled: true });
    expect(all.products).toHaveLength(20);
    expect(all.products[4]).toMatchObject({ id: 19, name: "Discontinued snack", active: 0 });
  });

  it("resolves the names like the Blade view", async () => {
    const { products, productGroups } = await loadProductsList(fx.context(), {
      ...ALL,
      includeDisabled: true,
    });
    expect(products.find((p) => p.id === 10)).toMatchObject({
      location_name: "Cellar",
      min_stock_amount: 6,
      qu_purchase_name: "Crate",
      qu_stock_name: "Bottle",
      product_group_id: 4,
      product_group_name: "Drinks",
      shopping_location_name: "",
    });
    // Inactive group: not found among the active groups, so empty; units and stores from all rows.
    expect(products.find((p) => p.id === 19)).toMatchObject({
      product_group_name: "",
      qu_stock_name: "Old unit",
      shopping_location_name: "Closed market",
    });
    expect(productGroups.map((g) => g.name)).toEqual(["Baking", "Dairy", "Drinks", "Meat"]);
  });

  it("filters by stock status like the legacy subqueries", async () => {
    const inStock = await loadProductsList(fx.context(), { ...ALL, status: "only_in_stock" });
    expect(inStock.products).toHaveLength(18);
    const out = await loadProductsList(fx.context(), {
      ...ALL,
      includeDisabled: true,
      status: "only_out_of_stock",
    });
    expect(out.products.map((p) => p.id)).toEqual([19, 20]);
    // An unknown status filters nothing.
    expect((await loadProductsList(fx.context(), { ...ALL, status: null })).products).toHaveLength(
      19,
    );
  });
});

describe("loadBarcodeFormData (StockController::ProductBarcodesEditForm, edge fixture)", () => {
  it("parses the route argument", () => {
    expect(parsePageId("new")).toBe("new");
    expect(parsePageId("3")).toBe(3);
    expect(parsePageId("x")).toBeNull();
  });

  it("returns null for a missing barcode", async () => {
    expect(await loadBarcodeFormData(fx.context(), 9999, 1)).toBeNull();
  });

  it("loads the create mode with the product's conversions and active stores", async () => {
    const data = await loadBarcodeFormData(fx.context(), "new", 1);
    expect(data?.barcode).toBeNull();
    expect(data?.product).toMatchObject({ id: 1, name: "Milk" });
    expect(data?.conversions).toHaveLength(7);
    expect(data?.shoppingLocations.map((s) => s.name)).toEqual(["Market A", "Market B"]);
    expect(data?.quantityUnits.map((u) => u.name)).toContain("Old unit");
  });

  it("loads the edit mode, falling back to the barcode's product", async () => {
    const data = await loadBarcodeFormData(fx.context(), 1, null);
    expect(data?.barcode).toEqual({
      id: 1,
      product_id: 1,
      barcode: "4000000000017",
      qu_id: 7,
      amount: 1,
      shopping_location_id: 1,
      note: "Single carton",
    });
    expect(data?.product?.id).toBe(1);
  });
});
