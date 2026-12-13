// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["meal_plan_sections"];

describe("prevent_internal_meal_plan_section_removal trigger parity", () => {
  it("rejects deleting the internal section -1", async () => {
    const result = await expectTriggerParity(
      "edge",
      "DELETE FROM meal_plan_sections WHERE id = -1",
      (repo) => repo.delete("meal_plan_sections", { id: -1 }),
      TABLES,
    );
    expect(result.error).toContain(
      "This is an internally used/required default section and therefore can't be deleted",
    );
  });

  it("deletes another section", async () => {
    const result = await expectTriggerParity(
      "edge",
      "DELETE FROM meal_plan_sections WHERE id = 2",
      (repo) => repo.delete("meal_plan_sections", { id: 2 }),
      TABLES,
    );
    expect(result.error).toBeFalsy();
  });
});
