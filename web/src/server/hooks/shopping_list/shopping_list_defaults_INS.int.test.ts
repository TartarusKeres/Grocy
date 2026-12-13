// Owner WP: P2-09
import { describe, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/** `expectTriggerParity` for `it`/`it.each` bodies (which must resolve to void). */
const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  await expectTriggerParity(...args);
};

const TABLES = ["shopping_list"];

describe("shopping_list_defaults_INS trigger parity", () => {
  it("defaults a missing unit to the purchase unit", () =>
    parity(
      "edge",
      "INSERT INTO shopping_list (product_id, amount) VALUES (2, 3)",
      (repo) => repo.insert("shopping_list", { product_id: 2, amount: 3 }),
      TABLES,
    ));

  it("defaults an empty unit and keeps a given one", async () => {
    await parity(
      "edge",
      "INSERT INTO shopping_list (product_id, amount, qu_id) VALUES (2, 3, '')",
      (repo) => repo.insert("shopping_list", { product_id: 2, amount: 3, qu_id: "" as never }),
      TABLES,
    );
    await parity(
      "edge",
      "INSERT INTO shopping_list (product_id, amount, qu_id) VALUES (2, 3, 5)",
      (repo) => repo.insert("shopping_list", { product_id: 2, amount: 3, qu_id: 5 }),
      TABLES,
    );
  });

  it("leaves the unit NULL for a note-only item and an unknown product", async () => {
    await parity(
      "edge",
      "INSERT INTO shopping_list (note, amount) VALUES ('Note', 1)",
      (repo) => repo.insert("shopping_list", { note: "Note", amount: 1 }),
      TABLES,
    );
    await parity(
      "edge",
      "INSERT INTO shopping_list (product_id, amount) VALUES (999, 1)",
      (repo) => repo.insert("shopping_list", { product_id: 999, amount: 1 }),
      TABLES,
    );
  });

  it.each(["''", "'abc'", "'2'", "1.5"])("normalises amount %s", (amount) =>
    parity(
      "edge",
      `INSERT INTO shopping_list (product_id, amount) VALUES (2, ${amount})`,
      (repo) =>
        repo.insert("shopping_list", {
          product_id: 2,
          amount: (amount.startsWith("'") ? amount.slice(1, -1) : Number(amount)) as never,
        }),
      TABLES,
    ),
  );
});
