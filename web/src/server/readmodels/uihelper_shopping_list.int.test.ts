// Owner WP: P2-09
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("uihelper_shopping_list parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("uihelper_shopping_list", fixture),
  );
});
