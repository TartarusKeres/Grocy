// Owner WP: P5-09
import { afterAll, describe, expect, it } from "vitest";

import { setupFixtureDatabase, sqliteOracle } from "../../../../tests/helpers";

import { loadConsumePageData, parseConsumeQuery } from "./load";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

describe("consume page data (edge fixture)", () => {
  it("products and recipes like StockController::Consume", async () => {
    const data = await loadConsumePageData(fx.context());
    const products = oracle.all(
      `SELECT id, name, barcodes FROM products_view WHERE active = 1
       AND id IN (SELECT product_id FROM stock_current WHERE amount_aggregated > 0) ORDER BY name`,
    );
    expect(data.products.length).toBeGreaterThan(0);
    expect(data.products).toEqual(
      products.map((p) => ({ id: p.id, name: p.name, barcodes: p.barcodes ?? null })),
    );
    const recipes = oracle.all(
      "SELECT id, name FROM recipes WHERE type = 'normal' ORDER BY name COLLATE NOCASE",
    );
    expect(data.recipes).toEqual(recipes);
    expect(data.formatOptions).toBeDefined();
  });

  it("query parameters", () => {
    expect(parseConsumeQuery({})).toEqual({ embedded: false, locationId: null, stockId: null });
    expect(parseConsumeQuery({ embedded: "", locationId: "3", stockId: "abc" })).toEqual({
      embedded: true,
      locationId: 3,
      stockId: "abc",
    });
    expect(parseConsumeQuery({ locationId: "x" }).locationId).toBeNull();
  });
});
