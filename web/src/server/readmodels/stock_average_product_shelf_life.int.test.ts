// Owner WP: P2-06
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("stock_average_product_shelf_life parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("stock_average_product_shelf_life", fixture),
  );
});
