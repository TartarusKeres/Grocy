// Owner WP: P2-13
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("chores_execution_average_frequency parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("chores_execution_average_frequency", fixture),
  );
});
