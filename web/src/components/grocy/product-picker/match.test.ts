// Owner WP: P4-04
import { describe, expect, it } from "vitest";

import {
  barcodesOf,
  findProductPrefill,
  productForName,
  productOptions,
  resolveProductCode,
  someNameContains,
} from "./match";

const products = [
  { id: 1, name: "Cookies", barcodes: "4006381333931,ABC123" },
  { id: 2, name: "Chocolate", barcodes: null },
  { id: 3, name: "Milk", barcodes: ["9900"] },
];

describe("product picker matching", () => {
  it("reads comma lists and arrays of barcodes", () => {
    expect(barcodesOf(products[0]!)).toEqual(["4006381333931", "ABC123"]);
    expect(barcodesOf(products[1]!)).toEqual([]);
    expect(productOptions(products)[0]).toEqual({
      id: 1,
      label: "Cookies",
      searchText: "4006381333931,ABC123",
    });
  });

  it("resolves a barcode case-insensitively and exactly", () => {
    expect(resolveProductCode(products, "abc123")).toEqual({
      product_id: 1,
      barcode: "abc123",
      grocycode: false,
      stock_entry_id: null,
    });
    expect(resolveProductCode(products, "9900")?.product_id).toBe(3);
    expect(resolveProductCode(products, "990")).toBeNull();
    expect(resolveProductCode(products, "")).toBeNull();
  });

  it("resolves product and stock entry grocycodes, nothing else", () => {
    expect(resolveProductCode(products, "grcy:p:2")).toEqual({
      product_id: 2,
      barcode: "grcy:p:2",
      grocycode: true,
      stock_entry_id: null,
    });
    expect(resolveProductCode(products, "grcy:p:3:6512a1b2c3d4e")).toEqual({
      product_id: 3,
      barcode: "grcy:p:3:6512a1b2c3d4e",
      grocycode: true,
      stock_entry_id: "6512a1b2c3d4e",
    });
    expect(resolveProductCode(products, "grcy:p:99")).toBeNull();
    expect(resolveProductCode(products, "grcy:c:1")).toBeNull();
    expect(resolveProductCode(products, "grcy:r:2")).toBeNull();
  });

  it("matches names like legacy", () => {
    expect(productForName(products, " milk ")?.id).toBe(3);
    expect(productForName(products, "mil")).toBeNull();
    expect(someNameContains(products, "Choc")).toBe(true);
    expect(someNameContains(products, "choc")).toBe(false);
  });

  it("prefills by barcode first, then by name (case-sensitive)", () => {
    expect(findProductPrefill(products, "9900")?.id).toBe(3);
    expect(findProductPrefill(products, "Co")?.id).toBe(1);
    expect(findProductPrefill(products, "ilK")).toBeNull();
    expect(findProductPrefill(products, "")).toBeNull();
  });
});
