// Owner WP: P2-09
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("shopping_lists_view parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("shopping_lists_view", fixture),
  );
});
