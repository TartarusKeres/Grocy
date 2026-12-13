// Owner WP: P2-03
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("product_qu_relations parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("product_qu_relations", fixture, { ordered: true }),
  );
});
