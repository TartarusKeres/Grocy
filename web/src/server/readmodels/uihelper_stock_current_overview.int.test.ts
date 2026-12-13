// Owner WP: P2-05
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("uihelper_stock_current_overview parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("uihelper_stock_current_overview", fixture),
  );
});
