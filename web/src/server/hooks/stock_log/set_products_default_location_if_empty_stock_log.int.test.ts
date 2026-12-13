// Owner WP: P2-06
import { describe, it } from "vitest";

import { TABLES, logRow, parity, sqlInsert } from "./testing";

describe("set_products_default_location_if_empty_stock_log trigger parity", () => {
  it("sets the product's default location when none is given", () =>
    parity(
      "edge",
      sqlInsert(logRow({ location_id: null })),
      (repo) => repo.insert("stock_log", logRow({ location_id: null })),
      TABLES,
    ));

  it("keeps a given location", () =>
    parity(
      "edge",
      sqlInsert(logRow({ location_id: 4 })),
      (repo) => repo.insert("stock_log", logRow({ location_id: 4 })),
      TABLES,
    ));

  it("keeps an empty-string location (not NULL)", () =>
    parity(
      "edge",
      sqlInsert(logRow({ location_id: "" })),
      (repo) => repo.insert("stock_log", logRow({ location_id: "" })),
      TABLES,
    ));

  it("sets NULL for an unknown product", () =>
    parity(
      "edge",
      sqlInsert(logRow({ product_id: 999, location_id: null })),
      (repo) => repo.insert("stock_log", logRow({ product_id: 999, location_id: null })),
      TABLES,
    ));
});
