// Owner WP: P2-09
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = ["shopping_list"];

describe("shopping_list_defaults_UPD trigger parity", () => {
  it.each([
    ["NULL", null],
    ["''", ""],
  ])("defaults a cleared unit (%s) to the purchase unit", (sql, value) =>
    parity(
      "edge",
      `UPDATE shopping_list SET qu_id = ${sql} WHERE id = 1`,
      (repo) => repo.update("shopping_list", { id: 1 }, { qu_id: value as never }),
      TABLES,
    ),
  );

  it("changes the product of a note-only item", () =>
    parity(
      "edge",
      "UPDATE shopping_list SET product_id = 2 WHERE id = 7",
      (repo) => repo.update("shopping_list", { id: 7 }, { product_id: 2 }),
      TABLES,
    ));

  it.each(["''", "'x'", "3"])("normalises amount %s", (amount) =>
    parity(
      "edge",
      `UPDATE shopping_list SET amount = ${amount} WHERE id = 2`,
      (repo) =>
        repo.update(
          "shopping_list",
          { id: 2 },
          { amount: (amount.startsWith("'") ? amount.slice(1, -1) : Number(amount)) as never },
        ),
      TABLES,
    ),
  );

  it("updates every row of a list", () =>
    parity(
      "edge",
      "UPDATE shopping_list SET qu_id = NULL, done = 1 WHERE shopping_list_id = 1",
      (repo) => repo.update("shopping_list", { shopping_list_id: 1 }, { qu_id: null, done: 1 }),
      TABLES,
    ));
});
