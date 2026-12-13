// Owner WP: P2-07
import { describe, it } from "vitest";

import { expectTriggerParity, type SqliteOracle } from "../../../../../../tests/helpers";
import { BOOKING_TABLES, legacyCompact, sqlInsert, type SqlValues } from "../common/testing";
import { compactStockEntries } from "./service";

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

/** Split entries: copies of stock rows 24 (product 10) and 10 (product 9) under new stock ids. */
const SPLITS: SqlValues[] = [
  {
    product_id: 10,
    amount: 0.1,
    best_before_date: "2026-01-20",
    purchased_date: "2026-01-15",
    stock_id: "6968d6c000001",
    price: 0.85,
    location_id: 2,
  },
  {
    product_id: 10,
    amount: 0.2,
    best_before_date: "2026-01-20",
    purchased_date: "2026-01-15",
    stock_id: "6968d6c00aaaa",
    price: 0.85,
    location_id: 2,
  },
  {
    product_id: 9,
    amount: 100,
    best_before_date: "2999-12-31",
    purchased_date: "2026-01-15",
    stock_id: "6968d6c00bbbb",
    price: 2.5,
    location_id: 4,
  },
  // Label-per-unit entries are never compacted
  {
    product_id: 13,
    amount: 1,
    best_before_date: "2026-02-05",
    purchased_date: "2026-01-15",
    stock_id: "x6968d6c00001",
    location_id: 2,
  },
  {
    product_id: 13,
    amount: 1,
    best_before_date: "2026-02-05",
    purchased_date: "2026-01-15",
    stock_id: "x6968d6c00002",
    location_id: 2,
  },
];

const LOGS = SPLITS.map((s) => ({
  product_id: s.product_id!,
  amount: s.amount!,
  stock_id: s.stock_id!,
  transaction_type: "purchase",
  user_id: 1,
}));

function seed(oracle: SqliteOracle): void {
  for (const s of SPLITS) oracle.exec(sqlInsert("stock", s));
  for (const l of LOGS) oracle.exec(sqlInsert("stock_log", l));
}

describe("compactStockEntries: legacy parity (edge)", () => {
  it.each([
    ["one product", 10],
    ["all products", null],
  ] as const)("%s", (_name, productId) =>
    parity(
      "edge",
      (oracle) => {
        seed(oracle);
        legacyCompact(oracle, productId);
      },
      async (repo, ctx) => {
        for (const s of SPLITS) await repo.insert("stock", s as never);
        for (const l of LOGS) await repo.insert("stock_log", l as never);
        await compactStockEntries(ctx, productId);
      },
      BOOKING_TABLES,
    ),
  );
});
