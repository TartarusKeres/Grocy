// Owner WP: P2-06
import { describe, it } from "vitest";

import { TABLES, parity } from "./testing";

describe("stock_log_DEL trigger parity", () => {
  it("deletes the cache rows of the product whose id equals the deleted row id (legacy)", () =>
    parity(
      "edge",
      "DELETE FROM stock_log WHERE id = 10",
      (repo) => repo.delete("stock_log", { id: 10 }),
      TABLES,
    ));

  it("deletes several rows", () =>
    parity(
      "edge",
      "DELETE FROM stock_log WHERE product_id = 10",
      (repo) => repo.delete("stock_log", { product_id: 10 }),
      TABLES,
    ));
});
