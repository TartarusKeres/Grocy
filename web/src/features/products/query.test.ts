// Owner WP: P5-05
import { describe, expect, it } from "vitest";

import {
  base64FileName,
  clearedProductsListHref,
  effectiveProductSearch,
  parseProductsListQuery,
  productPictureUrl,
  productsListHref,
  safeReturnPath,
} from "./query";

describe("products list query", () => {
  it("parses include_disabled, filter and product-group like products.js", () => {
    expect(parseProductsListQuery({})).toEqual({
      includeDisabled: false,
      status: "all",
      productGroupId: null,
    });
    expect(
      parseProductsListQuery({
        include_disabled: "",
        filter: "only_in_stock",
        "product-group": "2",
      }),
    ).toEqual({ includeDisabled: true, status: "only_in_stock", productGroupId: 2 });
    // Unknown values select nothing and filter nothing (runner: ?filter=outofstock, 29 rows).
    expect(parseProductsListQuery({ filter: "outofstock" }).status).toBeNull();
    expect(parseProductsListQuery({ "product-group": "x" }).productGroupId).toBeNull();
  });

  it("adds and removes the reload parameters, keeping others", () => {
    expect(productsListHref("", { includeDisabled: true })).toBe("/products?include_disabled=true");
    expect(productsListHref("include_disabled=true&filter=x", { includeDisabled: false })).toBe(
      "/products?filter=x",
    );
    expect(productsListHref("product-group=2", { status: "only_out_of_stock" })).toBe(
      "/products?product-group=2&filter=only_out_of_stock",
    );
    expect(productsListHref("filter=only_in_stock", { status: "all" })).toBe("/products");
    expect(clearedProductsListHref("include_disabled=true&filter=only_in_stock&a=1")).toBe(
      "/products?a=1",
    );
  });

  it("treats the search value all as no search", () => {
    expect(effectiveProductSearch("all")).toBe("");
    expect(effectiveProductSearch("beer")).toBe("beer");
  });

  it("builds the picture URL with the base64 file name", () => {
    expect(base64FileName("pic.jpg")).toBe("cGljLmpwZw==");
    expect(base64FileName("ä.png")).toBe("w6QucG5n");
    expect(productPictureUrl("pic.jpg")).toBe(
      "/api/files/productpictures/cGljLmpwZw%3D%3D?force_serve_as=picture&best_fit_width=64&best_fit_height=64",
    );
  });

  it("only accepts same-origin return paths", () => {
    expect(safeReturnPath("/product/1")).toBe("/product/1");
    expect(safeReturnPath("//evil")).toBeNull();
    expect(safeReturnPath("https://x")).toBeNull();
    expect(safeReturnPath(null)).toBeNull();
  });
});
