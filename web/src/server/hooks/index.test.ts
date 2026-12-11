import { describe, expect, it } from "vitest";

import { TRIGGER_SCHEMA } from "@/server/contracts";

import { hooks, hooksFor } from "./index";

describe("hook registry", () => {
  it("lists all 58 hooks in legacy firing order", () => {
    expect(hooks.map((h) => [h.table, h.timing, h.event, h.name])).toEqual(
      TRIGGER_SCHEMA.map((t) => [t.table, t.timing, t.event, t.name]),
    );
  });

  it("selects hooks per table, timing and event in firing order", () => {
    expect(hooksFor("products", "AFTER", "INSERT").map((h) => h.name)).toEqual([
      "prevent_self_referenced_parent_product_INS",
      "products_default_qu_conversions_INS",
      "products_INS",
      "default_qu_id_price",
      "default_qu_id_consume",
      "enforce_min_stock_amount_for_cumulated_childs_INS",
      "enforce_parent_product_id_null_when_empty_INS",
    ]);
    expect(hooksFor("stock_next_use", "INSTEAD OF", "UPDATE").map((h) => h.name)).toEqual([
      "stock_next_use_UPD",
    ]);
    expect(hooksFor("locations", "AFTER", "DELETE")).toEqual([]);
  });
});
