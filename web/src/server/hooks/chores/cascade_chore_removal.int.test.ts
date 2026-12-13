// Owner WP: P2-13
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

describe("cascade_chore_removal trigger parity", () => {
  it("deletes the chore's log rows", async () => {
    await expectTriggerParity(
      "edge",
      "DELETE FROM chores WHERE id = 7",
      (repo) => repo.delete("chores", { id: 7 }),
      ["chores", "chores_log"],
    );
  });

  it("leaves other chores' log rows alone when nothing is logged", async () => {
    await expectTriggerParity(
      "edge",
      "DELETE FROM chores WHERE id = 8",
      (repo) => repo.delete("chores", { id: 8 }),
      ["chores", "chores_log"],
    );
  });
});
