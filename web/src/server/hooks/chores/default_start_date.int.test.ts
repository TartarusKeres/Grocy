// Owner WP: P2-13
import { describe, expect, it } from "vitest";

import { expectTriggerParity } from "../../../../tests/helpers";

/**
 * Both triggers set `start_date` to `DATETIME('now', 'localtime')`. The legacy side uses the real
 * time, so `start_date` is masked in the comparison and checked against the clock separately.
 */
const MASK = { ignoreColumns: { chores: ["start_date"] } };
const FIXTURE_NOW = "2026-01-15 12:00:00";

async function startDates(
  legacy: string,
  call: Parameters<typeof expectTriggerParity>[2],
): Promise<{ current: unknown }> {
  let current: unknown;
  const result = await expectTriggerParity(
    "edge",
    legacy,
    async (repo, ctx) => {
      await call(repo, ctx);
      current = (await repo.findOne("chores", { name: "P2-13 test" }))?.start_date;
    },
    ["chores"],
    MASK,
  );
  expect(result.legacyError).toBeUndefined();
  expect(result.error).toBeUndefined();
  return { current };
}

describe("default_start_date_when_empty_INS/UPD trigger parity", () => {
  it.each([
    ["omitted", "", {}],
    ["NULL", ", start_date", { start_date: null }],
    ["''", ", start_date", { start_date: "" }],
  ] as const)("INSERT with start_date %s gets the current time", async (label, column, values) => {
    const value = label === "omitted" ? "" : `, ${label}`;
    const { current } = await startDates(
      `INSERT INTO chores (name, period_type${column}) VALUES ('P2-13 test', 'daily'${value})`,
      (repo) => repo.insert("chores", { name: "P2-13 test", period_type: "daily", ...values }),
    );
    expect(current).toBe(FIXTURE_NOW);
  });

  it("INSERT keeps a given start_date", async () => {
    const { current } = await startDates(
      "INSERT INTO chores (name, period_type, start_date) VALUES ('P2-13 test', 'daily', '2025-03-04')",
      (repo) =>
        repo.insert("chores", {
          name: "P2-13 test",
          period_type: "daily",
          start_date: "2025-03-04",
        }),
    );
    expect(current).toBe("2025-03-04");
  });

  it.each([
    ["NULL", null],
    ["''", ""],
  ] as const)("UPDATE clearing start_date to %s sets the current time", async (sql, value) => {
    const { current } = await startDates(
      `UPDATE chores SET start_date = ${sql}, name = 'P2-13 test' WHERE id = 3`,
      (repo) => repo.update("chores", { id: 3 }, { start_date: value, name: "P2-13 test" }),
    );
    expect(current).toBe(FIXTURE_NOW);
  });

  it("UPDATE keeps a start_date", async () => {
    const { current } = await startDates(
      "UPDATE chores SET name = 'P2-13 test' WHERE id = 6",
      (repo) => repo.update("chores", { id: 6 }, { name: "P2-13 test" }),
    );
    expect(current).toBe("2024-12-11 09:00:00");
  });
});
