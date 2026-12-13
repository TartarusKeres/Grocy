// Owner WP: P2-13
import { afterAll, describe, expect, it } from "vitest";

import { sqliteOracle } from "../../../../tests/helpers";
import {
  choresAssignedUsersResolved,
  choresCurrent,
  choresExecutionAverageFrequency,
  choresExecutionTimeline,
  choresExecutionUsersStatistics,
} from "./views";

/**
 * The chore views on generated scenarios (every period type, rollover, date-only tracking, month
 * ends, leap days, undone and date-only log rows), compared with the legacy view SQL run by
 * SQLite. `DATETIME('now', 'localtime')` is replaced by a fixed instant.
 */

const NOW = "2026-01-15 12:00:00";
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

const PERIODS: [string, number, number | null, string | null][] = [
  ["manually", 1, null, null],
  ["hourly", 12, null, null],
  ["hourly", 72, null, null],
  ["daily", 1, null, null],
  ["daily", 3, null, null],
  ["weekly", 1, null, "monday,thursday"],
  ["weekly", 3, null, "saturday"],
  ["weekly", 2, null, "sunday,wednesday,friday"],
  ["weekly", 1, null, null],
  ["monthly", 1, 31, null],
  ["monthly", 2, 15, null],
  ["monthly", 1, null, null],
  ["yearly", 1, null, null],
  ["yearly", 2, null, null],
  ["adaptive", 1, null, null],
];
const STARTS = ["2025-01-31 09:30:00", "2024-02-29", "2026-01-16 08:00:00"];
const LOGS: [string, number][][] = [
  [],
  [["2026-01-10 18:45:00", 0]],
  [
    ["2025-12-31 07:00:00", 0],
    ["2026-01-02 08:30:00", 0],
    ["2026-01-14 00:00:00", 1],
  ],
  [
    ["2024-02-29 10:00:00", 0],
    ["2025-01-31", 0],
    ["2025-02-01 13:00:00", 0],
  ],
  [["2026-01-12 10:00:00", 1]],
];

function buildScenario(): void {
  oracle.exec("DELETE FROM chores_log");
  oracle.exec("DELETE FROM chores");
  let id = 0;
  let logId = 0;
  for (const [periodType, interval, days, config] of PERIODS) {
    for (const start of STARTS) {
      for (const logs of LOGS) {
        for (const flags of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]) {
          id++;
          oracle.exec(
            `INSERT INTO chores (id, name, period_type, period_interval, period_days, period_config,
              start_date, track_date_only, rollover, assignment_type, assignment_config, active,
              rescheduled_date, rescheduled_next_execution_assigned_to_user_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'random', ?, ?, ?, ?)`,
            [
              id,
              `Chore ${id}`,
              periodType,
              interval,
              days,
              config,
              start,
              flags[0],
              flags[1],
              ["1,2", "", null, "3,4,1"][id % 4],
              id % 13 === 0 ? 0 : 1,
              id % 11 === 0 ? "2026-02-01" : id % 17 === 0 ? "" : null,
              id % 7 === 0 ? 2 : id % 9 === 0 ? "" : null,
            ],
          );
          for (const [tracked, undone] of logs) {
            logId++;
            oracle.exec(
              "INSERT INTO chores_log (id, chore_id, tracked_time, done_by_user_id, undone) VALUES (?, ?, ?, ?, ?)",
              [logId, id, tracked, (logId % 4) + 1, undone],
            );
          }
        }
      }
    }
  }
}

function viewSql(view: string): string {
  const [row] = oracle.all("SELECT sql FROM sqlite_master WHERE name = ?", [view]);
  const sql = String(row!.sql).replace(/^CREATE VIEW \w+\s+AS/i, "");
  return sql.replaceAll(/DATETIME\('now', 'localtime'\)/gi, `'${NOW}'`);
}

const key = (row: Record<string, unknown>) => JSON.stringify(row);
const sorted = (rows: Record<string, unknown>[]) =>
  rows
    .map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v === "" ? null : v])))
    .map(key)
    .sort();

describe("chore views on generated scenarios", () => {
  buildScenario();
  const data = {
    chores: oracle.table("chores"),
    log: oracle.table("chores_log"),
    users: oracle.table("users"),
  };

  it.each([
    ["chores_current", () => choresCurrent(data, NOW)],
    ["chores_assigned_users_resolved", () => choresAssignedUsersResolved(data)],
    ["chores_execution_users_statistics", () => choresExecutionUsersStatistics(data)],
    ["chores_execution_timeline", () => choresExecutionTimeline(data)],
    ["chores_execution_average_frequency", () => choresExecutionAverageFrequency(data)],
  ] as const)("%s", (view, compute) => {
    const expected = oracle.all(`SELECT * FROM (${viewSql(view)})`);
    expect(expected.length).toBeGreaterThan(10);
    expect(sorted(compute())).toEqual(sorted(expected));
  });
});
