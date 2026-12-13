// Owner WP: P2-06
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";
import { TABLES, logRow, parity, sqlInsert } from "./testing";

describe("stock_log_INS trigger parity", () => {
  it.each(["edge", "demo"] as const)("refreshes both caches after a purchase (%s)", (fixture) =>
    parity(
      fixture,
      sqlInsert(logRow({ product_id: 10, price: 0.95, purchased_date: "2026-01-15" })),
      (repo) =>
        repo.insert(
          "stock_log",
          logRow({ product_id: 10, price: 0.95, purchased_date: "2026-01-15" }),
        ),
      TABLES,
    ),
  );

  it("replaces the cache rows after a consume (new ids, same values)", () =>
    parity(
      "edge",
      sqlInsert(
        logRow({
          product_id: 10,
          amount: -1,
          transaction_type: "consume",
          stock_id: "6968d6c008846",
        }),
      ),
      (repo) =>
        repo.insert(
          "stock_log",
          logRow({
            product_id: 10,
            amount: -1,
            transaction_type: "consume",
            stock_id: "6968d6c008846",
          }),
        ),
      TABLES,
    ));

  it("takes the newest stock-edit-new entry of an edited purchase", () =>
    parity(
      "edge",
      sqlInsert(
        logRow({
          product_id: 8,
          amount: 2000,
          price: 0.002,
          transaction_type: "stock-edit-new",
          stock_id: "6968d6c00850b",
          purchased_date: "2025-11-17",
        }),
      ),
      (repo) =>
        repo.insert(
          "stock_log",
          logRow({
            product_id: 8,
            amount: 2000,
            price: 0.002,
            transaction_type: "stock-edit-new",
            stock_id: "6968d6c00850b",
            purchased_date: "2025-11-17",
          }),
        ),
      TABLES,
    ));

  it("averages integer prices with integer division, like SQLite", async () => {
    const rows = [
      logRow({ product_id: 2, amount: 1, price: 1, stock_id: "p206-int-a" }),
      logRow({ product_id: 2, amount: 1, price: 2, stock_id: "p206-int-b" }),
    ];
    await expectTriggerParity(
      "edge",
      rows.map(sqlInsert),
      async (repo) => {
        for (const r of rows) await repo.insert("stock_log", r);
      },
      TABLES,
    );
  });

  it("adds no cache rows for a product without prices", () =>
    parity(
      "edge",
      sqlInsert(logRow({ product_id: 20, price: null })),
      (repo) => repo.insert("stock_log", logRow({ product_id: 20, price: null })),
      TABLES,
    ));

  it("treats an empty-string price as text (greater than 0)", () =>
    parity(
      "edge",
      sqlInsert(logRow({ product_id: 20, price: "" })),
      (repo) => repo.insert("stock_log", logRow({ product_id: 20, price: "" })),
      TABLES,
    ));
});
