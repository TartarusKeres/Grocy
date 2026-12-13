// Owner WP: P2-04
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("product_barcodes_view parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("product_barcodes_view", fixture),
  );
});
