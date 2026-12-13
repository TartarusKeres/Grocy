// Owner WP: P2-09
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

describe("remove_items_from_deleted_shopping_list trigger parity", () => {
  it.each([1, 2, 3])("removes the items of list %i", async (id) => {
    await expectTriggerParity(
      "edge",
      `DELETE FROM shopping_lists WHERE id = ${id}`,
      (repo) => repo.delete("shopping_lists", { id }),
      ["shopping_lists", "shopping_list"],
    );
  });
});
