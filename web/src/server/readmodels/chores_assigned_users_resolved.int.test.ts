// Owner WP: P2-13
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("chores_assigned_users_resolved parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", (fixture) =>
    expectReadModelParity("chores_assigned_users_resolved", fixture),
  );
});
