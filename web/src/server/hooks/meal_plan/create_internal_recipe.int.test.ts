// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

const TABLES = ["meal_plan", "recipes", "recipes_nestings", "recipes_pos"];

const toSql = (values: Record<string, string | number>) =>
  `INSERT INTO meal_plan (${Object.keys(values).join(", ")}) VALUES (${Object.values(values)
    .map((v) => (typeof v === "string" ? `'${v}'` : String(v)))
    .join(", ")})`;

const parity = async (...args: Parameters<typeof expectTriggerParity>): Promise<void> => {
  const result = await expectTriggerParity(...args);
  expect(result.error).toBeFalsy();
};

// recipes_pos's qu_id check (P2-10's recipes_pos hooks) rejects the internal ingredient row, in
// legacy too: the whole meal_plan INSERT rolls back.
const QU_MESSAGE = "Provided qu_id doesn't have a related conversion for that product";

describe("create_internal_recipe trigger parity", () => {
  it.each([
    [
      "a recipe on a planned day",
      { day: "2026-01-15", type: "recipe", recipe_id: 4, recipe_servings: 2 },
    ],
    [
      "a recipe already planned that day",
      { day: "2026-01-15", type: "recipe", recipe_id: 5, recipe_servings: 3 },
    ],
    ["a recipe on a new day in a new week", { day: "2026-02-02", type: "recipe", recipe_id: 3 }],
    ["a recipe in week 00", { day: "2026-01-04", type: "recipe", recipe_id: 3 }],
    [
      "a product",
      { day: "2026-01-16", type: "product", product_id: 14, product_amount: 1.5, product_qu_id: 2 },
    ],
    ["a note", { day: "2026-01-23", type: "note", note: "Party" }],
    ["a recipe with '' recipe_id", { day: "2026-01-15", type: "recipe", recipe_id: "" }],
    [
      "a product with '' product_qu_id",
      { day: "2026-01-16", type: "product", product_id: 14, product_amount: 1, product_qu_id: "" },
    ],
    ["a datetime day", { day: "2026-01-15 10:00", type: "recipe", recipe_id: 3 }],
  ] as const)("inserts %s", (_label, values) =>
    parity("edge", toSql(values), (repo) => repo.insert("meal_plan", values as never), TABLES),
  );

  it.each([
    [
      "a product in a unit without conversion",
      { day: "2026-01-16", type: "product", product_id: 14, product_amount: 1, product_qu_id: 3 },
    ],
    [
      "a product with '' product_id",
      { day: "2026-01-16", type: "product", product_id: "", product_amount: 1 },
    ],
  ] as const)("rejects %s like legacy", async (_label, values) => {
    const result = await expectTriggerParity(
      "edge",
      toSql(values),
      (repo) => repo.insert("meal_plan", values as never),
      TABLES,
    );
    expect(result.legacyError).toContain(QU_MESSAGE);
    expect(result.error).toContain(QU_MESSAGE);
  });

  it("creates the first internal recipes in an empty database", () =>
    parity(
      "empty",
      "INSERT INTO meal_plan (day, type, note) VALUES ('2026-01-15', 'note', 'x')",
      (repo) => repo.insert("meal_plan", { day: "2026-01-15", type: "note", note: "x" }),
      TABLES,
    ));
});
