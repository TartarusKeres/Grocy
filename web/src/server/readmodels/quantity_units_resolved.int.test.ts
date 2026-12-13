// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("quantity_units_resolved parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("quantity_units_resolved", fixture, { ordered: true }),
  );
});
