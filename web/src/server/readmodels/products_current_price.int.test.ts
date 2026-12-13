// Owner WP: P2-06
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("products_current_price parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("products_current_price", fixture),
  );
});
