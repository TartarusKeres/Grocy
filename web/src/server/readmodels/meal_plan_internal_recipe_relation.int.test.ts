// Owner WP: P2-12
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("meal_plan_internal_recipe_relation parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("meal_plan_internal_recipe_relation", fixture),
  );
});
