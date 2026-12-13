// Owner WP: P5-12
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import {
  loadItemFormData,
  loadShoppingList,
  loadShoppingListPage,
  parseListArgument,
  parseSelectedListId,
} from "./loaders";

const fx = setupFixtureDatabase("demo");

describe("shopping list loaders (demo fixture)", () => {
  it("loads list 1 like StockController::ShoppingList (runner: 5 items, $15.82, 2 below min)", async () => {
    const data = await loadShoppingListPage(fx.context(), 1);
    expect(data.lists.map((l) => `${l.name} (${l.item_count})`)).toEqual(["Shopping list (5)"]);
    expect(data.selectedList?.id).toBe(1);
    expect(data.items).toHaveLength(5);
    // Ordered by product name (NOCASE), the note-only item (NULL name) first.
    expect(data.items[0]).toMatchObject({ id: 1, product_id: null, note: "Some good snacks" });
    expect(data.missingProductsCount).toBe(2);
    expect(data.totalValue).toBeCloseTo(15.82, 2);
    expect(data.items.filter((i) => i.below_min_stock).length).toBeGreaterThan(0);
  });

  it("shows an empty table for an unknown list", async () => {
    const data = await loadShoppingListPage(fx.context(), 999);
    expect(data.items).toEqual([]);
    expect(data.selectedList).toBeNull();
  });

  it("loads the item form (create and edit) and the list form", async () => {
    const create = await loadItemFormData(fx.context(), "new");
    expect(create?.item).toBeNull();
    expect(create?.products.length).toBeGreaterThan(0);
    const edit = await loadItemFormData(fx.context(), 4);
    expect(edit?.item).toMatchObject({ id: 4, product_id: 3, amount: 3, qu_id: 3 });
    expect(await loadItemFormData(fx.context(), 999)).toBeNull();
    expect(await loadShoppingList(fx.context(), 1)).toEqual({ id: 1, name: "Shopping list" });
  });

  it("parses the page arguments", () => {
    expect(parseSelectedListId(undefined)).toBe(1);
    expect(parseSelectedListId("3")).toBe(3);
    expect(parseSelectedListId("x")).toBe(1);
    expect(parseListArgument("new")).toBe("new");
    expect(parseListArgument("x")).toBeNull();
  });
});
