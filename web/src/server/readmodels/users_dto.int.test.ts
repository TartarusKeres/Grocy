// Owner WP: P2-01
import { describe, it } from "vitest";

import { expectReadModelParity } from "../../../tests/helpers";

describe("users_dto parity", () => {
  it.each(["edge", "demo", "empty"] as const)("%s", async (fixture) => {
    await expectReadModelParity("users_dto", fixture, { ordered: true });
  });
});
