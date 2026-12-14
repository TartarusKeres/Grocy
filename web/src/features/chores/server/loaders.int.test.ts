// Owner WP: P5-16
import { afterAll, describe, expect, it } from "vitest";

import { setupFixtureDatabase, sqliteOracle } from "../../../../tests/helpers";

import {
  loadChoreForm,
  loadChoreTracking,
  loadChoresJournal,
  loadChoresList,
  loadChoresOverview,
} from "./loaders";

const fx = setupFixtureDatabase("edge");
const oracle = sqliteOracle("edge");
afterAll(() => oracle.close());

describe("chores loaders (edge fixture)", () => {
  it("overview: active chores with names, assignees and consistent counts", async () => {
    const data = await loadChoresOverview(fx.context(), { user: "3" });
    const active = oracle.all("SELECT id FROM chores WHERE active = 1") as { id: number }[];
    expect(data.rows.map((r) => r.chore_id).sort()).toEqual(active.map((c) => c.id).sort());
    const windows = data.rows.find((r) => r.chore_id === 5)!;
    expect(windows.chore_name).toBe("Clean windows");
    expect(windows.period_type).toBe("monthly");
    expect(windows.rescheduled_date).toBe("2026-01-18 10:00:00");
    expect(windows.is_rescheduled).toBe(true);
    expect(data.rows.find((r) => r.chore_id === 1)!.next).toBeNull();
    expect(data.dueSoonDays).toBe(5);
    expect(data.userFilter).toBe("3");
    expect(data.counts.overdue).toBe(data.rows.filter((r) => r.due_type === "overdue").length);
    expect(data.counts.duesoon).toBeGreaterThanOrEqual(data.counts.duetoday);
    const assigned = data.rows.find((r) => r.assigned_user_id !== null)!;
    expect(assigned.assigned_user_name).toBe(
      data.users.find((u) => u.id === assigned.assigned_user_id)!.display_name,
    );
    expect((await loadChoresOverview(fx.context(), { user: "x" })).userFilter).toBe("");
  });

  it("tracking: active chores by name and users by username", async () => {
    const data = await loadChoreTracking(fx.context());
    expect(data.chores.map((c) => c.name)).not.toContain("Old chore");
    const names = data.chores.map((c) => c.name.toLowerCase());
    expect([...names].sort()).toEqual(names);
    expect(data.chores.find((c) => c.id === 3)).toMatchObject({
      period_type: "daily",
      track_date_only: true,
    });
    expect(data.users.map((u) => u.username)).toEqual(["admin", "alice", "bob", "carol"]);
  });

  it("journal: all months, chore filter, defaults and row flags", async () => {
    const all = await loadChoresJournal(fx.context(), { months: "9999" });
    const [{ n }] = oracle.all("SELECT COUNT(*) AS n FROM chores_log") as [{ n: number }];
    expect(all.rows).toHaveLength(n);
    const times = all.rows.map((r) => r.tracked_time);
    expect([...times].sort().reverse()).toEqual(times);
    expect(all.rows.find((r) => r.id === 10)).toMatchObject({ undone: true });
    expect(all.rows.find((r) => r.id === 10)!.undone_on).not.toBeNull();
    expect(all.rows.find((r) => r.id === 4)).toMatchObject({ skipped: true, late: false });
    // Tracked 22:00, scheduled 18:00: tracked late.
    expect(all.rows.find((r) => r.id === 2)).toMatchObject({ late: true, done_by: "Bob" });

    const one = await loadChoresJournal(fx.context(), { months: "9999", chore: "7", embedded: "" });
    expect(one.rows.map((r) => r.id).sort()).toEqual([10, 8, 9].sort());
    expect(one.choreId).toBe("7");
    expect(one.embedded).toBe(true);

    const fallback = await loadChoresJournal(fx.context(), { months: "1.5", chore: "x" });
    expect(fallback.months).toBe("12");
    expect(fallback.choreId).toBe("");
    expect(fallback.chores.map((c) => c.name)).not.toContain("Old chore");
  });

  it("list: active chores, or all with include_disabled", async () => {
    const active = await loadChoresList(fx.context(), false);
    const all = await loadChoresList(fx.context(), true);
    expect(active.some((c) => c.name === "Old chore")).toBe(false);
    expect(all.find((c) => c.name === "Old chore")?.active).toBe(0);
    expect(all.find((c) => c.id === 4)?.period_type).toBe("weekly");
  });

  it("form: chore row, tracked flag, products with stock unit, unknown id", async () => {
    const edit = await loadChoreForm(fx.context(), 7);
    expect(edit?.chore).toMatchObject({
      name: "Descale kettle",
      period_type: "adaptive",
      consume_product_on_execution: 1,
      product_id: 16,
      product_amount: 20,
      assignment_config: "1,2,3,4",
    });
    expect(edit?.tracked).toBe(true);
    expect(edit?.products.find((p) => p.id === 16)?.qu_stock_name).not.toBe("");
    const create = await loadChoreForm(fx.context(), "new");
    expect(create?.chore).toBeNull();
    expect(create?.tracked).toBe(false);
    expect(await loadChoreForm(fx.context(), 999)).toBeNull();
  });
});
