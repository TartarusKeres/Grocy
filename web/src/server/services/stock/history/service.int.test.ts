// Owner WP: P2-06
import { afterAll, describe, expect, it } from "vitest";

import { NotFoundError } from "@/server/contracts";

import { setupFixtureDatabase, sqliteOracle } from "../../../../../tests/helpers";
import {
  getProductPriceHistory,
  getSpendingsReport,
  getStockJournal,
  getStockJournalSummary,
  type SpendingsGroupBy,
} from "./service";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

/** Legacy SQL on the fixture DB; `''` is shown as `null` like the API (PDO NULL_EMPTY_STRING). */
const legacy = (sql: string) =>
  oracle
    .all(sql)
    .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v === "" ? null : v])));
const FIXTURE_TODAY = "2026-01-15";

describe("stock history services (edge)", () => {
  it("getProductPriceHistory: newest first with the shopping location", async () => {
    const rows = await getProductPriceHistory(fx.context(), 10);
    const expected = legacy(
      "SELECT * FROM products_price_history WHERE product_id = 10 ORDER BY purchased_date DESC",
    );
    expect(rows.map((r) => [r.date, r.price])).toEqual(
      expected.map((r) => [r.purchased_date, r.price]),
    );
    for (const [i, r] of rows.entries()) {
      expect(r.shopping_location?.id ?? null).toEqual(expected[i]!.shopping_location_id ?? null);
    }
  });

  it("getProductPriceHistory: unknown or inactive product", async () => {
    await expect(getProductPriceHistory(fx.context(), 999)).rejects.toThrow(NotFoundError);
    await expect(getProductPriceHistory(fx.context(), 19)).rejects.toThrow(
      "Product does not exist or is inactive",
    );
  });

  it.each([1, 6, 9999])("getStockJournal: last %i months", async (months) => {
    const rows = await getStockJournal(fx.context(), { months });
    const expected = legacy(
      `SELECT id FROM uihelper_stock_journal WHERE row_created_timestamp > DATE('${FIXTURE_TODAY}', '-${months} months') ORDER BY row_created_timestamp DESC, id`,
    );
    expect(rows.map((r) => r.id).sort()).toEqual(expected.map((r) => r.id).sort());
    const stamps = rows.map((r) => String(r.row_created_timestamp));
    expect(stamps).toEqual([...stamps].sort().reverse());
  });

  it("getStockJournal: one product", async () => {
    const rows = await getStockJournal(fx.context(), { months: 9999, productId: 10 });
    const expected = legacy(
      "SELECT id FROM uihelper_stock_journal WHERE product_id = 10 ORDER BY row_created_timestamp DESC",
    );
    expect(rows.map((r) => r.id).sort()).toEqual(expected.map((r) => r.id).sort());
  });

  it("getStockJournalSummary: filters", async () => {
    const all = await getStockJournalSummary(fx.context());
    expect(all.length).toBe(legacy("SELECT * FROM uihelper_stock_journal_summary").length);
    const filtered = await getStockJournalSummary(fx.context(), {
      productId: 10,
      userId: 1,
      transactionType: "purchase",
    });
    expect(filtered).toEqual(
      legacy(
        "SELECT * FROM uihelper_stock_journal_summary WHERE product_id = 10 AND user_id = 1 AND transaction_type = 'purchase'",
      ),
    );
  });

  const SQL: Record<SpendingsGroupBy, (where: string) => string> = {
    product: (
      where,
    ) => `SELECT p.id AS id, p.name AS name, pg.id AS group_id, pg.name AS group_name, SUM(pph.amount * pph.price) AS total
      FROM products_price_history pph JOIN products p ON pph.product_id = p.id LEFT JOIN product_groups pg ON p.product_group_id = pg.id
      WHERE ${where} GROUP BY p.id, p.name, pg.id, pg.name ORDER BY p.name COLLATE NOCASE`,
    productgroup: (
      where,
    ) => `SELECT pg.id AS id, pg.name AS name, SUM(pph.amount * pph.price) AS total
      FROM products_price_history pph JOIN products p ON pph.product_id = p.id LEFT JOIN product_groups pg ON p.product_group_id = pg.id
      WHERE ${where} GROUP BY pg.id, pg.name ORDER BY pg.name COLLATE NOCASE`,
    store: (where) => `SELECT sl.id AS id, sl.name AS name, SUM(pph.amount * pph.price) AS total
      FROM products_price_history pph JOIN products p ON pph.product_id = p.id LEFT JOIN shopping_locations sl ON pph.shopping_location_id = sl.id
      WHERE ${where} GROUP BY sl.id, sl.name ORDER BY sl.NAME COLLATE NOCASE`,
  };
  const base = "pph.transaction_type != 'self-production'";
  const range = `${base} AND pph.purchased_date BETWEEN '2025-01-01' AND '2026-12-31'`;

  const near = (rows: readonly object[]) =>
    rows.map((r) =>
      Object.fromEntries(
        Object.entries(r).map(([k, v]) => [k, typeof v === "number" ? Number(v.toFixed(9)) : v]),
      ),
    );

  it.each(["product", "productgroup", "store"] as const)(
    "getSpendingsReport: group by %s",
    async (groupBy) => {
      const rows = await getSpendingsReport(fx.context(), {
        startDate: "2025-01-01",
        endDate: "2026-12-31",
        groupBy,
      });
      expect(near(rows)).toEqual(near(legacy(SQL[groupBy](range))));
    },
  );

  it("getSpendingsReport: default range is the current month", async () => {
    const rows = await getSpendingsReport(fx.context());
    expect(near(rows)).toEqual(
      near(legacy(SQL.product(`${base} AND pph.purchased_date >= '2026-01-01'`))),
    );
  });

  it.each([
    ["ungrouped", "pg.id IS NULL"],
    ["1", "pg.id = 1"],
    ["all", "1 = 1"],
  ])("getSpendingsReport: product group %s", async (productGroup, where) => {
    const rows = await getSpendingsReport(fx.context(), {
      startDate: "2025-01-01",
      endDate: "2026-12-31",
      productGroup,
    });
    expect(near(rows)).toEqual(near(legacy(SQL.product(`${range} AND ${where}`))));
  });
});
