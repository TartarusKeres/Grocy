// Owner WP: P5-11
import { afterAll, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase, sqliteOracle } from "../../../../tests/helpers";

import { loadJournalSummary, loadSpendings, loadStockJournal } from "./loaders";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

describe("stock journal loaders (edge fixture)", () => {
  it("journal: every row with months=9999, newest first, formatted", async () => {
    const data = await loadStockJournal(fx.context(), { months: "9999" });
    const expected = oracle.all(
      "SELECT id FROM uihelper_stock_journal ORDER BY row_created_timestamp DESC, id",
    );
    expect(data.rows).toHaveLength(expected.length);
    expect(data.rows.length).toBeGreaterThan(0);
    expect(data.months).toBe("9999");
    const times = data.rows.map((r) => r.row_created_timestamp);
    expect([...times].sort().reverse()).toEqual(times);
    for (const row of data.rows) expect(row.amount_text).toMatch(/\d.* \S/);
    expect(data.rows.find((r) => r.undone)?.undone_on).not.toBeNull();
  });

  it("journal: product filter and invalid parameters", async () => {
    const [{ product_id: productId }] = oracle.all(
      "SELECT product_id FROM stock_log GROUP BY product_id ORDER BY COUNT(*) DESC LIMIT 1",
    ) as [{ product_id: number }];
    const data = await loadStockJournal(fx.context(), {
      months: "9999",
      product: String(productId),
      embedded: "",
    });
    const [{ n }] = oracle.all(
      "SELECT COUNT(*) AS n FROM uihelper_stock_journal WHERE product_id = ?",
      [productId],
    ) as [{ n: number }];
    expect(data.rows).toHaveLength(n);
    expect(data.productId).toBe(String(productId));
    expect(data.embedded).toBe(true);
    // FILTER_VALIDATE_INT fails: defaults (6 months, all products).
    const fallback = await loadStockJournal(fx.context(), { months: "x", product: "1.5" });
    expect(fallback.months).toBe("6");
    expect(fallback.productId).toBe("");
  });

  it("journal: active products and locations by name, users", async () => {
    const data = await loadStockJournal(fx.context(), {});
    const products = oracle.all(
      "SELECT id, name FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE",
    );
    expect(data.products).toEqual(products);
    const locations = oracle.all("SELECT id, name FROM locations ORDER BY name COLLATE NOCASE");
    expect(data.locations).toEqual(locations);
    expect(data.users.length).toBeGreaterThan(0);
  });

  it("summary: rows like the view, filtered by query parameters", async () => {
    const all = await loadJournalSummary(fx.context(), {});
    const [{ n }] = oracle.all("SELECT COUNT(*) AS n FROM uihelper_stock_journal_summary") as [
      { n: number },
    ];
    expect(all.rows).toHaveLength(n);
    const first = all.rows[0]!;
    const filtered = await loadJournalSummary(fx.context(), {
      product_id: String(first.product_id),
      transaction_type: first.transaction_type,
    });
    const expected = oracle.all(
      "SELECT amount FROM uihelper_stock_journal_summary WHERE product_id = ? AND transaction_type = ?",
      [first.product_id, first.transaction_type],
    );
    expect(filtered.rows.map((r) => r.amount).sort()).toEqual(
      expected.map((r) => Number(r.amount)).sort(),
    );
    expect((await loadJournalSummary(fx.context(), { user_id: "abc" })).rows).toEqual([]);
  });

  it("spendings: totals per group like the legacy SQL", async () => {
    const range = { start_date: "2000-01-01", end_date: "2999-12-31" };
    const sql = (select: string, join: string, group: string) =>
      oracle.all(`SELECT ${select}, SUM(pph.amount * pph.price) AS total
        FROM products_price_history pph JOIN products p ON pph.product_id = p.id ${join}
        WHERE pph.transaction_type != 'self-production'
          AND pph.purchased_date BETWEEN '2000-01-01' AND '2999-12-31'
        GROUP BY ${group} ORDER BY name COLLATE NOCASE`);
    const round = (v: unknown) => Math.round(Number(v) * 1e6) / 1e6;

    const byProduct = await loadSpendings(fx.context(), range);
    const productRows = sql(
      "p.name AS name, pg.name AS group_name",
      "LEFT JOIN product_groups pg ON p.product_group_id = pg.id",
      "p.id, p.name, pg.id, pg.name",
    );
    expect(byProduct.rows.map((r) => [r.name, round(r.total), r.group_name])).toEqual(
      productRows.map((r) => [r.name, round(r.total), r.group_name ?? null]),
    );
    expect(byProduct.startDate).toBe("2000-01-01");

    const byStore = await loadSpendings(fx.context(), { ...range, "group-by": "store" });
    const storeRows = sql(
      "sl.name AS name",
      "LEFT JOIN shopping_locations sl ON pph.shopping_location_id = sl.id",
      "sl.id, sl.name",
    );
    expect(byStore.groupBy).toBe("store");
    expect(byStore.rows.map((r) => [r.name, round(r.total)])).toEqual(
      storeRows.map((r) => [r.name ?? null, round(r.total)]),
    );

    const ungrouped = await loadSpendings(fx.context(), { ...range, "product-group": "ungrouped" });
    expect(ungrouped.selectedGroup).toBe("ungrouped");
    expect(ungrouped.rows.every((r) => r.group_name === null)).toBe(true);
  });

  it("spendings: defaults to the current month and product grouping", async () => {
    const data = await loadSpendings(fx.context(), { "group-by": "nonsense" });
    const today = fx.context().clock.today();
    expect(data.groupBy).toBe("product");
    expect(data.startDate).toBe(`${today.slice(0, 8)}01`);
    expect(data.endDate.slice(0, 7)).toBe(today.slice(0, 7));
    expect(data.selectedGroup).toBe("");
  });
});

// FIX-010: NOT NULL accepts '' and the repository reads '' back as null; the pages crashed sorting it.
describe("stock journal loaders: empty names (FIX-010)", () => {
  it("journal and summary list an empty-named product and location first", async () => {
    const ctx = fx.context();
    const repo = createRepository(ctx);
    const productId = await repo.insert("products", {
      name: "",
      location_id: 1,
      qu_id_purchase: 1,
      qu_id_stock: 1,
      qu_id_consume: 1,
      qu_id_price: 1,
    });
    const locationId = await repo.insert("locations", { name: "" });

    const journal = await loadStockJournal(ctx, {});
    expect(journal.products[0]).toEqual({ id: productId, name: "" });
    expect(journal.locations[0]).toEqual({ id: locationId, name: "" });

    const summary = await loadJournalSummary(ctx, {});
    expect(summary.products[0]).toEqual({ id: productId, name: "" });
  });
});
