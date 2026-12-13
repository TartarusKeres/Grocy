import { describe, expect, it } from "vitest";

import {
  choreGrocycode,
  parseGrocycode,
  productGrocycode,
  recipeGrocycode,
  stockEntryGrocycode,
} from "@/lib/grocycode";
import { NotFoundError, ValidationError } from "@/server/contracts";
import { productIdFromGrocycode, resolveStockGrocycode } from "@/server/services/grocycode";

import { FIXTURES, tableSnapshot, viewSnapshot } from "../../../../tests/helpers/fixtures";

describe("resolveStockGrocycode", () => {
  it("resolves product and stock entry codes", () => {
    expect(resolveStockGrocycode("grcy:p:3")).toEqual({ product_id: 3, stock_entry_id: null });
    expect(resolveStockGrocycode("grcy:p:3:6968d6c0021e7")).toEqual({
      product_id: 3,
      stock_entry_id: "6968d6c0021e7",
    });
    // legacy `if ($gc->GetExtraData())`: [''] is truthy
    expect(resolveStockGrocycode("grcy:p:3:")).toEqual({ product_id: 3, stock_entry_id: "" });
    expect(productIdFromGrocycode("grcy:p:12:x")).toBe(12);
  });

  it("returns null for plain barcodes and non-grocycodes", () => {
    expect(resolveStockGrocycode("4006381333931")).toBeNull();
    expect(resolveStockGrocycode("grcy:x:1")).toBeNull();
    expect(productIdFromGrocycode("GRCY:p:1")).toBeNull();
  });

  it("rejects grocycodes of other types like legacy", () => {
    for (const code of ["grcy:c:1", "grcy:r:1", "grcy:b:1"]) {
      expect(() => resolveStockGrocycode(code)).toThrow(ValidationError);
      expect(() => resolveStockGrocycode(code)).toThrow("Invalid Grocycode");
    }
  });

  it("rejects non-numeric product ids", () => {
    for (const code of ["grcy:p", "grcy:p:", "grcy:p:abc", "grcy:p:1.5"]) {
      expect(() => resolveStockGrocycode(code)).toThrow(NotFoundError);
    }
  });
});

// Every grocycode form legacy generates, over the fixture data.
describe.each(FIXTURES)("fixture %s grocycodes", (fx) => {
  it("product codes match product_barcodes_view and resolve to the product", () => {
    const rows = viewSnapshot(fx, "product_barcodes_view").rows.filter((r) =>
      String(r.barcode).startsWith("grcy:"),
    );
    const products = tableSnapshot(fx, "products").rows;
    expect(rows).toHaveLength(products.length);
    for (const row of rows) {
      expect(productGrocycode(row.product_id as number)).toBe(row.barcode);
      expect(resolveStockGrocycode(row.barcode as string)).toEqual({
        product_id: row.product_id,
        stock_entry_id: null,
      });
    }
  });

  it("stock entry codes resolve to the entry's product and stock_id", () => {
    for (const entry of tableSnapshot(fx, "stock").rows) {
      const code = stockEntryGrocycode({
        product_id: entry.product_id as number,
        stock_id: entry.stock_id as string,
      });
      expect(resolveStockGrocycode(code)).toEqual({
        product_id: entry.product_id,
        stock_entry_id: entry.stock_id,
      });
    }
  });

  it("chore and recipe codes parse to their type and id", () => {
    for (const chore of tableSnapshot(fx, "chores").rows) {
      const parsed = parseGrocycode(choreGrocycode(chore.id as number));
      expect(parsed).toEqual({
        ok: true,
        grocycode: { type: "c", id: String(chore.id), extra: [] },
      });
    }
    for (const recipe of tableSnapshot(fx, "recipes").rows) {
      const parsed = parseGrocycode(recipeGrocycode(recipe.id as number));
      expect(parsed).toEqual({
        ok: true,
        grocycode: { type: "r", id: String(recipe.id), extra: [] },
      });
    }
  });
});
