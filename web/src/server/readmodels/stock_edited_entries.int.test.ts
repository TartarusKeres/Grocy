// Owner WP: P2-06
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("stock_edited_entries parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("stock_edited_entries", fixture),
  );
});
