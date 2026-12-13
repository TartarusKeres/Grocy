// Owner WP: P2-05
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("stock_current_location_content parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("stock_current_location_content", fixture),
  );
});
