// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("products_resolved parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("products_resolved", fixture),
  );
});
