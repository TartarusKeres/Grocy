// Owner WP: P2-05
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("stock_missing_products parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("stock_missing_products", fixture),
  );
});
