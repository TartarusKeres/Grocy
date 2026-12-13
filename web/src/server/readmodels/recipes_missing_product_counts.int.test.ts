// Owner WP: P2-10
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("recipes_missing_product_counts parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("recipes_missing_product_counts", fixture),
  );
});
