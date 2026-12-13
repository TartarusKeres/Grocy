// Owner WP: P2-05
import { afterAll, describe, expect, it } from "vitest";

import { NotFoundError } from "@/server/contracts";
import { getReadModel } from "@/server/readmodels";

import { setupFixtureDatabase, sqliteOracle } from "../../../../../tests/helpers";
import {
  getCurrentStock,
  getCurrentStockLocationContent,
  getCurrentStockLocations,
  getDueProducts,
  getExpiredProducts,
  getLocationStockEntries,
  getMissingProducts,
  getProductDetails,
  getProductStockEntries,
  getProductStockLocations,
  getStockEntry,
  type ProductStockEntriesOptions,
} from "./service";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

/** The legacy `$sql` of a `StockService` getter, run on the fixture DB. */
const legacy = (sql: string) => oracle.all(sql);
const ids = (rows: readonly object[], key = "product_id") =>
  rows.map((r) => (r as Record<string, unknown>)[key]);

/** `date('now', '<n> days')` at the fixture instant (2026-01-15 12:00, UTC). */
const fixtureDate = (days: number) =>
  new Date(Date.parse("2026-01-15T00:00:00Z") + days * 86_400_000).toISOString().slice(0, 10);

describe("stock query services (edge)", () => {
  it("getCurrentStock: one row per product with its product", async () => {
    const rows = await getCurrentStock(fx.context());
    const expected = legacy("SELECT * FROM stock_current");
    expect(ids(rows).sort()).toEqual([...new Set(ids(expected))].sort());
    for (const row of rows) {
      expect(row.product.id).toBe(row.product_id);
      const legacyRow = expected.find((e) => e.product_id === row.product_id)!;
      expect(row.amount).toBe(legacyRow.amount);
      expect(row.amount_aggregated).toBeCloseTo(Number(legacyRow.amount_aggregated));
    }
  });

  it.each([
    [5, false],
    [5, true],
    [0, false],
    [30, true],
  ])("getDueProducts(%i, excludeOverdue %s)", async (days, excludeOverdue) => {
    const rows = await getDueProducts(fx.context(), days, excludeOverdue);
    const where = excludeOverdue
      ? `WHERE best_before_date <= '${fixtureDate(days)}' AND best_before_date >= '${fixtureDate(0)}'`
      : `WHERE best_before_date <= '${fixtureDate(days)}'`;
    expect(ids(rows).sort()).toEqual(ids(legacy(`SELECT * FROM stock_current ${where}`)).sort());
  });

  it("getExpiredProducts", async () => {
    const rows = await getExpiredProducts(fx.context());
    const expected = legacy(
      `SELECT * FROM stock_current WHERE best_before_date < '${fixtureDate(0)}' AND due_type = 2`,
    );
    expect(ids(rows).sort()).toEqual(ids(expected).sort());
    expect(rows.length).toBeGreaterThan(0);
  });

  it("getMissingProducts", async () => {
    const rows = await getMissingProducts(fx.context());
    expect(ids(rows, "id")).toEqual(ids(legacy("SELECT * FROM stock_missing_products"), "id"));
    for (const row of rows) expect(row.product?.id).toBe(row.id);
  });

  it("getCurrentStockLocations", async () => {
    const rows = await getCurrentStockLocations(fx.context());
    expect(rows.length).toBe(legacy("SELECT * FROM stock_current_locations").length);
  });

  it.each([false, true])("getCurrentStockLocationContent(%s)", async (include) => {
    const rows = await getCurrentStockLocationContent(fx.context(), include);
    const expected = legacy(
      `SELECT IFNULL(sclc.location_id, p.location_id) AS location_id, p.id AS product_id, IFNULL(sclc.amount, 0) AS amount, IFNULL(sclc.amount_opened, 0) AS amount_opened FROM products p ${include ? "LEFT" : ""} JOIN stock_current_location_content sclc ON sclc.product_id = p.id WHERE p.active = 1 ORDER BY p.name`,
    );
    expect(rows).toEqual(expected);
  });

  it.each<[number, ProductStockEntriesOptions]>([
    [1, {}],
    [2, { allowSubproductSubstitution: true }],
    [1, { excludeOpened: true }],
    [10, { locationId: 2 }],
    [5, { allowSubproductSubstitution: true, excludeOpened: true }],
  ])("getProductStockEntries(%i, %o)", async (productId, options) => {
    const rows = await getProductStockEntries(fx.context(), productId, options);
    const products = options.allowSubproductSubstitution
      ? `(product_id IN (SELECT sub_product_id FROM products_resolved WHERE parent_product_id = ${productId}) OR product_id = ${productId})`
      : `product_id = ${productId}`;
    const open = options.excludeOpened ? "AND open = 0" : "AND open IN (0, 1)";
    const location =
      options.locationId !== undefined ? `AND location_id = ${options.locationId}` : "";
    const expected = legacy(`SELECT * FROM stock_next_use WHERE ${products} ${open} ${location}`);
    expect(ids(rows, "id")).toEqual(ids(expected, "id"));
  });

  it.each([
    [1, false],
    [2, true],
    [5, true],
  ])("getProductStockLocations(%i, %s)", async (productId, allow) => {
    const rows = await getProductStockLocations(fx.context(), productId, allow);
    const where = allow
      ? `(product_id IN (SELECT sub_product_id FROM products_resolved WHERE parent_product_id = ${productId}) OR product_id = ${productId})`
      : `product_id = ${productId}`;
    expect(rows).toEqual(legacy(`SELECT * FROM stock_current_locations WHERE ${where}`));
  });

  it("getLocationStockEntries", async () => {
    const rows = await getLocationStockEntries(fx.context(), 2);
    expect(ids(rows, "id")).toEqual(ids(legacy("SELECT * FROM stock WHERE location_id = 2"), "id"));
    await expect(getLocationStockEntries(fx.context(), 999)).rejects.toThrow(
      new NotFoundError("Location does not exist"),
    );
  });

  it("getStockEntry", async () => {
    expect((await getStockEntry(fx.context(), 3))?.note).toBe("Organic batch");
    expect(await getStockEntry(fx.context(), 999)).toBeNull();
  });

  it("getProductDetails: unknown or inactive product", async () => {
    await expect(getProductDetails(fx.context(), 999)).rejects.toThrow(
      "Product does not exist or is inactive",
    );
    await expect(getProductDetails(fx.context(), 19)).rejects.toThrow(
      "Product does not exist or is inactive",
    );
  });

  // Needs P2-06's `uihelper_product_details` read model.
  it.skipIf(getReadModel("uihelper_product_details").stub)(
    "getProductDetails: stock figures and units",
    async () => {
      const details = await getProductDetails(fx.context(), 2);
      expect(details.stock_amount).toBe(0);
      expect(details.stock_amount_aggregated).toBe(400);
      expect(details.is_aggregated_amount).toBe(1);
      expect((details.quantity_unit_stock as { id: number }).id).toBe(4);
    },
  );
});
