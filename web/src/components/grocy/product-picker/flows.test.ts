// Owner WP: P4-04
import { describe, expect, it } from "vitest";

import {
  externalLookupProductUrl,
  FLOW,
  newProductUrl,
  newProductWithBarcodeUrl,
  readPickerFlow,
  withoutFlowParams,
} from "./flows";

function query(url: string): URLSearchParams {
  return new URLSearchParams(url.split("?")[1]);
}

describe("product picker flows", () => {
  it("builds the create-product URL returning here with the name flow", () => {
    const url = newProductUrl("/shoppinglistitem/new?list=2", "Oat milk");
    expect(url.startsWith("/product/new?")).toBe(true);
    const q = query(url);
    expect(q.get("flow")).toBe(FLOW.NEW_PRODUCT_WITH_NAME);
    expect(q.get("name")).toBe("Oat milk");
    expect(q.get("returnto")).toBe("/shoppinglistitem/new?list=2&flow=InplaceNewProductWithName");
  });

  it("returns into the add-barcode flow after creating a product with a barcode", () => {
    const q = query(newProductWithBarcodeUrl("/purchase", "12345"));
    expect(q.get("flow")).toBe(FLOW.NEW_PRODUCT_WITH_BARCODE);
    expect(q.get("barcode")).toBe("12345");
    expect(q.get("returnto")).toBe(
      "/purchase?flow=InplaceAddBarcodeToExistingProduct&barcode=12345",
    );
  });

  it("edits the product an external lookup created", () => {
    const url = externalLookupProductUrl("/purchase", 42);
    expect(url.startsWith("/product/42?")).toBe(true);
    expect(query(url).get("returnto")).toBe("/purchase?flow=InplaceNewProductWithName");
  });

  it("reads and strips the flow parameters", () => {
    const params = new URLSearchParams(
      "flow=InplaceAddBarcodeToExistingProduct&barcode=12345&product-name=Oat%20milk&list=2",
    );
    expect(readPickerFlow(params)).toEqual({
      productName: "Oat milk",
      productId: null,
      pendingBarcode: "12345",
      inFlow: true,
    });
    expect(readPickerFlow(new URLSearchParams("product=7")).productId).toBe(7);
    expect(readPickerFlow(new URLSearchParams("barcode=1")).pendingBarcode).toBeNull();
    expect(withoutFlowParams("/purchase", params)).toBe("/purchase?list=2");
    expect(
      withoutFlowParams("/purchase", new URLSearchParams("flow=InplaceNewProductWithName")),
    ).toBe("/purchase");
  });

  it("keeps flows that are not the picker's own (shopping list → purchase)", () => {
    const params = new URLSearchParams("flow=shoppinglistitemtostock&product=21&listitemid=12");
    expect(withoutFlowParams("/purchase", params)).toBe(
      "/purchase?flow=shoppinglistitemtostock&product=21&listitemid=12",
    );
  });
});
