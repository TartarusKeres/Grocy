// Owner WP: P5-07
import { afterAll, describe, expect, it } from "vitest";

import { setupFixtureDatabase, sqliteOracle } from "../../../../tests/helpers";

import {
  loadLocationContentSheet,
  loadStockEntries,
  loadStockEntryForm,
  loadStockOverview,
  loadStockSettings,
} from "./loaders";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

const count = (sql: string, params: unknown[] = []) =>
  (oracle.all(sql, params) as [{ n: number }])[0].n;

describe("stock overview loaders (edge fixture)", () => {
  it("overview: in-stock or below-min rows of the view, with statuses and summary", async () => {
    const data = await loadStockOverview(fx.context());
    const ids = oracle
      .all(
        "SELECT product_id FROM uihelper_stock_current_overview WHERE is_in_stock_or_below_min_stock = 1 ORDER BY product_id",
      )
      .map((r) => (r as { product_id: number }).product_id);
    expect(data.rows.map((r) => r.product_id).sort((a, b) => a - b)).toEqual(ids);
    expect(data.rows.length).toBeGreaterThan(0);

    // Every row with stock is "instockX"; below-min rows carry the info tone unless due.
    for (const row of data.rows) {
      if (row.amount > 0) expect(row.statuses).toContain("instockX");
      if (row.statuses.includes("belowminstockamount") && row.statuses.length === 1) {
        expect(row.tone).toBe("info");
      }
      expect(row.amount_text).toMatch(/\d/);
    }
    const visible = count(
      "SELECT COUNT(DISTINCT sc.product_id) AS n FROM stock_current sc JOIN products p ON p.id = sc.product_id WHERE p.hide_on_stock_overview = 0",
    );
    expect(data.summary).toMatch(new RegExp(`^${visible} Products?, \\$[\\d,.]+ total value$`));
    expect(data.counts.belowminstockamount).toBe(
      count(
        "SELECT COUNT(*) AS n FROM stock_missing_products m JOIN products p ON p.id = m.id WHERE p.hide_on_stock_overview = 0",
      ),
    );
    expect(data.dueSoonDays).toBeGreaterThan(0);
    expect(data.locations).toEqual(
      oracle.all("SELECT id, name FROM locations WHERE active = 1 ORDER BY name COLLATE NOCASE"),
    );
  });

  it("stock entries: every entry, product filter parameter", async () => {
    const data = await loadStockEntries(fx.context(), {});
    expect(data.rows).toHaveLength(count("SELECT COUNT(*) AS n FROM uihelper_stock_entries"));
    expect(data.productId).toBe("");
    expect(data.embedded).toBe(false);
    const productId = data.rows[0]!.product_id;
    const filtered = await loadStockEntries(fx.context(), {
      product: String(productId),
      embedded: "",
    });
    expect(filtered.productId).toBe(String(productId));
    expect(filtered.embedded).toBe(true);
    const unknown = await loadStockEntries(fx.context(), { product: "999999" });
    expect(unknown.productId).toBe("");
    for (const row of data.rows) expect(row.price_text).toContain(" per ");
  });

  it("stock entry form: the entry and its stock unit; unknown ids are null", async () => {
    const [stock] = oracle.all("SELECT * FROM stock ORDER BY id LIMIT 1") as [
      { id: number; product_id: number; amount: number; purchased_date: string },
    ];
    const data = await loadStockEntryForm(fx.context(), String(stock.id));
    expect(data?.entry).toMatchObject({
      id: stock.id,
      product_id: stock.product_id,
      amount: stock.amount,
      purchased_date: stock.purchased_date,
    });
    expect(data?.quStockName).not.toBe("");
    expect(await loadStockEntryForm(fx.context(), "999999")).toBeNull();
    expect(await loadStockEntryForm(fx.context(), "abc")).toBeNull();
  });

  it("location content sheet: out-of-stock products only with the parameter", async () => {
    const inStock = await loadLocationContentSheet(fx.context(), {});
    const all = await loadLocationContentSheet(fx.context(), { include_out_of_stock: "true" });
    expect(inStock.includeOutOfStock).toBe(false);
    expect(all.includeOutOfStock).toBe(true);
    const rows = (d: typeof all) => d.locations.reduce((n, l) => n + l.rows.length, 0);
    expect(rows(inStock)).toBeGreaterThan(0);
    expect(rows(all)).toBeGreaterThanOrEqual(rows(inStock));
    const names = inStock.locations.map((l) => l.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("stock settings: active options by name", async () => {
    const data = await loadStockSettings(fx.context());
    expect(data.quantityUnits).toEqual(
      oracle.all(
        "SELECT id, name FROM quantity_units WHERE active = 1 ORDER BY name COLLATE NOCASE",
      ),
    );
  });
});
