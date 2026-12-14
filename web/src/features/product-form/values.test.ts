// Owner WP: P5-06
import { describe, expect, it } from "vitest";

import type { ProductFormFlags, ProductPresets, ProductRow } from "./types";
import {
  initialValues,
  redirectAfterSave,
  safeReturnPath,
  saveAction,
  toRequestBody,
  unitsAfterStockChange,
} from "./values";

const ALL_ON: ProductFormFlags = {
  stock: true,
  locationTracking: true,
  priceTracking: true,
  bestBeforeTracking: true,
  openedTracking: true,
  freezing: true,
  recipes: true,
};
const ALL_OFF: ProductFormFlags = {
  stock: true,
  locationTracking: false,
  priceTracking: false,
  bestBeforeTracking: false,
  openedTracking: false,
  freezing: false,
  recipes: false,
};
const NO_PRESETS: ProductPresets = {
  location_id: -1,
  product_group_id: -1,
  qu_id: -1,
  default_due_days: 0,
  treat_opened_as_out_of_stock: true,
};
const QUERY = { flow: null, name: null, returnto: null, closeAfterCreation: false };

const product: ProductRow = {
  id: 10,
  name: "Beer",
  description: null,
  product_group_id: 3,
  active: 1,
  location_id: 5,
  shopping_location_id: null,
  qu_id_purchase: 3,
  qu_id_stock: 8,
  qu_id_consume: 8,
  qu_id_price: 8,
  min_stock_amount: 6,
  default_best_before_days: 180,
  default_best_before_days_after_open: 3,
  default_best_before_days_after_freezing: 0,
  default_best_before_days_after_thawing: 0,
  enable_tare_weight_handling: 0,
  tare_weight: 0,
  not_check_stock_fulfillment_for_recipes: 0,
  parent_product_id: null,
  calories: 43,
  cumulate_min_stock_amount_of_sub_products: 0,
  due_type: 1,
  quick_consume_amount: 1,
  quick_open_amount: 1,
  hide_on_stock_overview: 0,
  should_not_be_frozen: 1,
  treat_opened_as_out_of_stock: 1,
  no_own_stock: 0,
  picture_file_name: null,
  default_consume_location_id: null,
  move_on_open: 0,
  disable_open: 0,
  default_purchase_price_type: 2,
};

describe("initialValues", () => {
  it("uses the product's columns in edit mode", () => {
    const v = initialValues(product, NO_PRESETS, ALL_ON);
    expect(v).toMatchObject({
      name: "Beer",
      description: "",
      qu_id_stock: 8,
      qu_id_purchase: 3,
      default_purchase_price_type: 2,
      should_not_be_frozen: 1,
    });
  });

  it("uses the Blade defaults in create mode without presets", () => {
    const v = initialValues(null, { ...NO_PRESETS, treat_opened_as_out_of_stock: false }, ALL_ON);
    expect(v).toMatchObject({
      name: "",
      active: 1,
      location_id: null,
      product_group_id: null,
      qu_id_stock: null,
      due_type: 1,
      default_best_before_days: 0,
      quick_consume_amount: 1,
      quick_open_amount: 1,
      default_purchase_price_type: 1,
      treat_opened_as_out_of_stock: 0,
    });
  });

  it("applies the product presets in create mode", () => {
    const presets = {
      location_id: 4,
      product_group_id: 2,
      qu_id: 3,
      default_due_days: 7,
      treat_opened_as_out_of_stock: true,
    };
    const v = initialValues(null, presets, ALL_ON);
    expect(v).toMatchObject({
      location_id: 4,
      product_group_id: 2,
      qu_id_stock: 3,
      qu_id_purchase: 3,
      qu_id_consume: 3,
      qu_id_price: 3,
      default_best_before_days: 7,
      treat_opened_as_out_of_stock: 1,
    });
    // The treat-opened preset only applies with opened tracking.
    expect(initialValues(null, presets, ALL_OFF).treat_opened_as_out_of_stock).toBe(0);
  });

  it("prefills the name for flow=InplaceNewProductWithName only", () => {
    expect(
      initialValues(null, NO_PRESETS, ALL_ON, { flow: "InplaceNewProductWithName", name: "Kiwi" })
        .name,
    ).toBe("Kiwi");
    expect(initialValues(null, NO_PRESETS, ALL_ON, { flow: "other", name: "Kiwi" }).name).toBe("");
  });
});

describe("unitsAfterStockChange", () => {
  it("moves empty units and units equal to the previous stock unit", () => {
    expect(
      unitsAfterStockChange({ qu_id_purchase: null, qu_id_consume: 2, qu_id_price: 5 }, 2, 4),
    ).toEqual({ qu_id_purchase: 4, qu_id_consume: 4 });
  });

  it("does not fill empty units when the stock unit is cleared", () => {
    expect(
      unitsAfterStockChange({ qu_id_purchase: null, qu_id_consume: 2, qu_id_price: 3 }, 2, null),
    ).toEqual({ qu_id_consume: null });
  });
});

describe("toRequestBody", () => {
  const values = initialValues(product, NO_PRESETS, ALL_ON);
  const state = { flags: ALL_ON, parentDisabled: false, minStockDisabled: false };

  it("posts every visible field (parent as parent_product_id)", () => {
    const body = toRequestBody(values, state);
    expect(body).toMatchObject({
      name: "Beer",
      parent_product_id: null,
      location_id: 5,
      min_stock_amount: 6,
      due_type: 1,
      default_best_before_days_after_open: 3,
      default_purchase_price_type: 2,
      disable_open: 0,
    });
    expect(body).not.toHaveProperty("product_id");
    expect(body).not.toHaveProperty("default_stock_label_type");
    expect(body).not.toHaveProperty("picture_file_name");
  });

  it("leaves out disabled inputs", () => {
    const body = toRequestBody(values, { ...state, parentDisabled: true, minStockDisabled: true });
    expect(body).not.toHaveProperty("parent_product_id");
    expect(body).not.toHaveProperty("min_stock_amount");
    expect(body).not.toHaveProperty("tare_weight");
    const tare = toRequestBody(
      { ...values, enable_tare_weight_handling: 1, tare_weight: 250 },
      state,
    );
    expect(tare.tare_weight).toBe(250);
  });

  it("posts the Blade's hidden fallbacks when features are disabled", () => {
    const body = toRequestBody(values, { ...state, flags: ALL_OFF });
    expect(body).toMatchObject({
      location_id: 1,
      default_consume_location_id: 1,
      shopping_location_id: 1,
      default_best_before_days: 1,
      due_type: 1,
      default_best_before_days_after_freezing: 0,
      default_best_before_days_after_thawing: 0,
      should_not_be_frozen: 0,
      not_check_stock_fulfillment_for_recipes: 0,
    });
    for (const key of [
      "move_on_open",
      "treat_opened_as_out_of_stock",
      "default_best_before_days_after_open",
      "default_purchase_price_type",
      "disable_open",
    ]) {
      expect(body).not.toHaveProperty(key);
    }
    const noOpened = toRequestBody(values, {
      ...state,
      flags: { ...ALL_ON, openedTracking: false },
    });
    expect(noOpened.default_best_before_days_after_open).toBe(1);
  });
});

describe("redirects", () => {
  it("continues to the product page or returns to the list", () => {
    expect(redirectAfterSave("continue", 7, "Kiwi", QUERY)).toBe("/product/7");
    expect(redirectAfterSave("return", 7, "Kiwi", QUERY)).toBe("/products?product=7");
  });

  it("goes to returnto, adding product-name with a flow", () => {
    expect(redirectAfterSave("continue", 7, "Kiwi", { ...QUERY, returnto: "/purchase" })).toBe(
      "/purchase",
    );
    expect(
      redirectAfterSave("continue", 7, "Kiwi & co", {
        ...QUERY,
        flow: "InplaceNewProductWithName",
        returnto: "/purchase?embedded",
      }),
    ).toBe("/purchase?embedded&product-name=Kiwi%20%26%20co");
    expect(
      redirectAfterSave("continue", 7, "Kiwi", { ...QUERY, flow: "x", returnto: "/purchase" }),
    ).toBe("/purchase?product-name=Kiwi");
  });

  it("closes the window with closeAfterCreation", () => {
    expect(redirectAfterSave("return", 7, "Kiwi", { ...QUERY, closeAfterCreation: true })).toBe(
      "close",
    );
  });

  it("ignores returnto outside the app", () => {
    expect(safeReturnPath("https://evil.example")).toBeNull();
    expect(safeReturnPath("//evil.example")).toBeNull();
    expect(safeReturnPath("/\\evil.example")).toBeNull();
    expect(safeReturnPath("/shoppinglist")).toBe("/shoppinglist");
    expect(redirectAfterSave("continue", 7, "Kiwi", { ...QUERY, returnto: "//x" })).toBe(
      "/product/7",
    );
  });

  it("maps Enter to the default submit button of the mode", () => {
    expect(saveAction("save", false)).toBe("continue");
    expect(saveAction("save", true)).toBe("return");
    expect(saveAction("continue", true)).toBe("continue");
  });
});
