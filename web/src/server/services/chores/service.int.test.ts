// Owner WP: P2-13
import { beforeEach, describe, expect, it } from "vitest";

import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../../../tests/helpers";
import { sequentialIds } from "../stock/bookings/common";
import {
  calculateNextExecutionAssignment,
  getChoreDetails,
  getCurrent,
  mergeChores,
  trackChore,
  undoChoreExecution,
} from "./service";

/**
 * Expected values were taken from the live legacy app (`mp oracle up edge`, POST
 * /chores/{id}/execute, /chores/executions/{id}/undo, GET /chores/{id}) at the fixture instant.
 */
const fx = setupFixtureDatabase("edge");
const ctx = () => fx.context();
const repo = () => createRepository(ctx());
const chore = async (id: number) => (await repo().findById("chores", id))!;
const logRow = async (id: number) => (await repo().findById("chores_log", id))!;

beforeEach(async () => {
  await fx.reseed();
});

describe("trackChore", () => {
  it("date-only chore: tracked at midnight, scheduled time from chores_current, alphabetical next user", async () => {
    const id = await trackChore(ctx(), 3, { trackedTime: "2026-01-15 09:30:00", doneBy: 1 });
    expect(id).toBe(12);
    expect(await logRow(12)).toMatchObject({
      chore_id: 3,
      tracked_time: "2026-01-15 00:00:00",
      done_by_user_id: 1,
      skipped: 0,
      undone: 0,
      scheduled_execution_time: "2026-01-15 23:59:59",
    });
    expect((await chore(3)).next_execution_assigned_to_user_id).toBe(2);
  });

  it("who-least-did-first picks the lowest count, ties by user id", async () => {
    await trackChore(ctx(), 2, { trackedTime: "2026-01-15 11:00:00", doneBy: 4 });
    expect(await logRow(12)).toMatchObject({
      tracked_time: "2026-01-15 11:00:00",
      scheduled_execution_time: "2026-01-15 10:00:00",
    });
    expect((await chore(2)).next_execution_assigned_to_user_id).toBe(1);
  });

  it("clears the rescheduling and recalculates the assignment", async () => {
    await trackChore(ctx(), 5, { trackedTime: "2026-01-15 11:00:00", doneBy: 2 });
    expect((await logRow(12)).scheduled_execution_time).toBe("2026-01-18 10:00:00");
    expect(await chore(5)).toMatchObject({
      rescheduled_date: null,
      rescheduled_next_execution_assigned_to_user_id: null,
      next_execution_assigned_to_user_id: 3,
    });
  });

  it("skips a scheduled chore; refuses to skip a manual one", async () => {
    await trackChore(
      ctx(),
      4,
      { trackedTime: "2026-01-15 11:00:00", doneBy: 2, skipped: true },
      { random: () => 0.6 },
    );
    expect(await logRow(12)).toMatchObject({
      tracked_time: "2026-01-15 00:00:00",
      skipped: 1,
      scheduled_execution_time: "2026-01-12 23:59:59",
    });
    // Random assignment over users 1-4 with the injected RNG: index floor(0.6 * 4) = 2.
    expect((await chore(4)).next_execution_assigned_to_user_id).toBe(3);

    await expect(
      trackChore(ctx(), 1, { trackedTime: "2026-01-15 11:00:00", skipped: true }),
    ).rejects.toThrow("Chores without a schedule can't be skipped");
  });

  it("consumes the configured product and defaults done by to the current user", async () => {
    await trackChore(ctx(), 7, { trackedTime: "2026-01-15 11:00:00" }, { newId: sequentialIds() });
    expect(await logRow(12)).toMatchObject({
      done_by_user_id: 1,
      scheduled_execution_time: "2026-01-05 12:00:00",
    });
    const stock = await repo().find("stock", { product_id: 16 });
    expect(stock.map((s) => s.amount)).toEqual([420]);
    const consumed = await repo().find("stock_log", {
      product_id: 16,
      transaction_type: "consume",
    });
    expect(consumed.at(-1)).toMatchObject({ amount: -20, transaction_id: "id0001" });
    expect((await chore(7)).next_execution_assigned_to_user_id).toBe(2);
  });

  it("refuses when not enough of the product is in stock", async () => {
    await repo().update("chores", { id: 7 }, { product_amount: 1000 });
    await expect(trackChore(ctx(), 7, { trackedTime: "2026-01-15 11:00:00" })).rejects.toThrow(
      "Chore has a product to consume on execution of which not enough is in stock",
    );
    expect(await repo().count("chores_log")).toBe(11);
  });

  it("refuses unknown chores and users", async () => {
    await expect(trackChore(ctx(), 99, { trackedTime: "2026-01-15 11:00:00" })).rejects.toThrow(
      "Chore does not exist",
    );
    await expect(
      trackChore(ctx(), 4, { trackedTime: "2026-01-15 11:00:00", doneBy: 99 }),
    ).rejects.toThrow("User does not exist");
  });
});

describe("getChoreDetails", () => {
  it("after tracking (legacy GET /chores/3)", async () => {
    await trackChore(ctx(), 3, { trackedTime: "2026-01-15 09:30:00", doneBy: 1 });
    const details = await getChoreDetails(ctx(), 3);
    expect(details).toMatchObject({
      last_tracked: "2026-01-15 00:00:00",
      tracked_count: 2,
      last_done_by: { id: 1, display_name: "admin" },
      next_estimated_execution_time: "2026-01-16 23:59:59",
      next_execution_assigned_user: { id: 2, display_name: "Alice Anderson" },
      average_execution_frequency_hours: 36,
    });
    expect(details.chore.id).toBe(3);
  });

  it("adaptive chore (legacy GET /chores/7)", async () => {
    await trackChore(ctx(), 7, { trackedTime: "2026-01-15 11:00:00" }, { newId: sequentialIds() });
    expect(await getChoreDetails(ctx(), 7)).toMatchObject({
      last_tracked: "2026-01-15 11:00:00",
      tracked_count: 3,
      next_estimated_execution_time: "2026-02-04 10:30:00",
      average_execution_frequency_hours: 479.5,
    });
  });

  it("refuses unknown chores", async () => {
    await expect(getChoreDetails(ctx(), 99)).rejects.toThrow("Chore does not exist");
  });
});

describe("undoChoreExecution", () => {
  it("marks the row undone and recalculates the assignment", async () => {
    await trackChore(ctx(), 3, { trackedTime: "2026-01-15 09:30:00", doneBy: 1 });
    await undoChoreExecution(ctx(), 12);
    expect(await logRow(12)).toMatchObject({ undone: 1, undone_timestamp: "2026-01-15 12:00:00" });
    expect((await chore(3)).next_execution_assigned_to_user_id).toBe(4);
    await expect(undoChoreExecution(ctx(), 12)).rejects.toThrow(
      "Execution does not exist or was already undone",
    );
  });
});

describe("calculateNextExecutionAssignment", () => {
  it("uses the rescheduled user when set; no-assignment gives null", async () => {
    await repo().update("chores", { id: 3 }, { rescheduled_next_execution_assigned_to_user_id: 3 });
    await calculateNextExecutionAssignment(ctx(), 3);
    expect((await chore(3)).next_execution_assigned_to_user_id).toBe(3);
    await calculateNextExecutionAssignment(ctx(), 6);
    expect((await chore(6)).next_execution_assigned_to_user_id).toBeNull();
  });

  it("alphabetical order: the user after the last one, wrapping around", async () => {
    // Chore 3: users 2, 3, 4 ("Alice Anderson", "Bob", "Cooper"); last done by 3 (Bob).
    await calculateNextExecutionAssignment(ctx(), 3);
    expect((await chore(3)).next_execution_assigned_to_user_id).toBe(4);
    await trackChore(ctx(), 3, { trackedTime: "2026-01-16 08:00:00", doneBy: 4 });
    expect((await chore(3)).next_execution_assigned_to_user_id).toBe(2);
  });

  it("random with one or no assigned user", async () => {
    await repo().update("chores", { id: 4 }, { assignment_config: "2" });
    await calculateNextExecutionAssignment(ctx(), 4, { random: () => 0.99 });
    expect((await chore(4)).next_execution_assigned_to_user_id).toBe(2);
    await repo().update("chores", { id: 4 }, { assignment_config: null });
    await calculateNextExecutionAssignment(ctx(), 4);
    expect((await chore(4)).next_execution_assigned_to_user_id).toBeNull();
  });
});

describe("getCurrent", () => {
  it("adds the assigned user to each chores_current row", async () => {
    const rows = await getCurrent(ctx());
    expect(rows.map((r) => r.chore_id)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(rows[0]!.next_execution_assigned_user).toBeNull();
    expect(rows[1]).toMatchObject({
      next_estimated_execution_time: "2026-01-15 10:00:00",
      next_execution_assigned_user: { id: 1, username: "admin" },
    });
  });
});

describe("mergeChores", () => {
  it("moves the log rows and deletes the removed chore", async () => {
    await mergeChores(ctx(), 2, 3);
    expect(await repo().findById("chores", 3)).toBeNull();
    const log = await repo().find("chores_log", { chore_id: 2 });
    expect(log.map((l) => l.id)).toEqual([1, 2, 3, 4]);
  });

  it("validates the ids", async () => {
    await expect(mergeChores(ctx(), 99, 3)).rejects.toThrow(
      "$choreIdToKeep does not exist or is inactive",
    );
    await expect(mergeChores(ctx(), 2, 99)).rejects.toThrow(
      "$choreIdToRemove does not exist or is inactive",
    );
    await expect(mergeChores(ctx(), 2, 2)).rejects.toThrow(
      "$choreIdToKeep cannot equal $choreIdToRemove",
    );
  });
});
