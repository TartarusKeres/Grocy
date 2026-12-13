// Owner WP: P3-02
import { describe, expect, it } from "vitest";

import { parseCondition, parseObjectsQuery, writePermission } from "./index";

describe("parseCondition (FilterData's preg_match)", () => {
  it("splits field, operator and value", () => {
    expect(parseCondition("amount>=5")).toEqual({
      field: "amount",
      operator: ">=",
      value: "5",
      orNull: false,
    });
    expect(parseCondition("name!~foo bar")).toMatchObject({ operator: "!~", value: "foo bar" });
    expect(parseCondition("due_date§^2026")).toMatchObject({ operator: "§", value: "^2026" });
    expect(parseCondition("product_id=NULL")).toMatchObject({ value: "NULL", orNull: true });
  });

  it("is an unanchored search, values limited to the legacy class", () => {
    // The class covers space..backslash, letters and *_.$#^|; `{` ends the match.
    expect(parseCondition("x name=a{b").value).toBe("a");
    expect(parseCondition("name=Käse, 'alt'").value).toBe("Käse, 'alt'");
    expect(() => parseCondition("=5")).toThrow("Invalid query");
    expect(() => parseCondition("a=5")).toThrow("Invalid query"); // field needs 2+ characters
  });
});

describe("parseObjectsQuery", () => {
  it("reads query[], query[n], order, limit and offset (intval)", () => {
    const ast = parseObjectsQuery(
      new URLSearchParams("query[]=id>1&query[0]=name~a&order=name:desc&limit=5x&offset=abc"),
    );
    expect(ast.conditions.map((c) => c.field)).toEqual(["id", "name"]);
    expect(ast).toMatchObject({ order: { field: "name", direction: "desc" }, limit: 5, offset: 0 });
    expect(parseObjectsQuery(new URLSearchParams(""))).toEqual({ conditions: [] });
  });
});

describe("writePermission", () => {
  it("maps entities like the legacy controller", () => {
    expect(writePermission("shopping_list", "add")).toBe("SHOPPINGLIST_ITEMS_ADD");
    expect(writePermission("shopping_lists", "delete")).toBe("SHOPPINGLIST_ITEMS_DELETE");
    expect(writePermission("recipes_nestings", "edit")).toBe("RECIPES");
    expect(writePermission("meal_plan", "delete")).toBe("RECIPES_MEALPLAN");
    expect(writePermission("api_keys", "delete")).toBeNull();
    expect(writePermission("api_keys", "add")).toBe("MASTER_DATA_EDIT");
    expect(writePermission("products", "edit")).toBe("MASTER_DATA_EDIT");
  });
});
