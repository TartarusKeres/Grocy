// Owner WP: P2-06
import { describe, it } from "vitest";

import { TABLES, parity } from "./testing";

describe("stock_log_UPD trigger parity", () => {
  it("undoing the last purchase moves last_purchased to the previous one", () =>
    parity(
      "edge",
      "UPDATE stock_log SET undone = 1, undone_timestamp = '2026-01-15 12:00:00' WHERE id = 12",
      (repo) =>
        repo.update(
          "stock_log",
          { id: 12 },
          { undone: 1, undone_timestamp: "2026-01-15 12:00:00" },
        ),
      TABLES,
    ));

  it("undoing every purchase of a product keeps the stale cache rows", () =>
    parity(
      "edge",
      "UPDATE stock_log SET undone = 1 WHERE product_id = 10 AND transaction_type = 'purchase'",
      (repo) =>
        repo.update("stock_log", { product_id: 10, transaction_type: "purchase" }, { undone: 1 }),
      TABLES,
    ));

  it.each(["edge", "demo"] as const)("a price change refreshes the average (%s)", (fixture) =>
    parity(
      fixture,
      "UPDATE stock_log SET price = 3.5 WHERE id = 11",
      (repo) => repo.update("stock_log", { id: 11 }, { price: 3.5 }),
      TABLES,
    ),
  );
});
