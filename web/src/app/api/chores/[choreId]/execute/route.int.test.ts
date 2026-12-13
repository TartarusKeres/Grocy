// Owner WP: P3-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
  return auth.ctx;
};

const { POST } = await import("./route");
const execute = async (choreId: string, body: unknown = {}) =>
  read(
    await POST(apiRequest("POST", `/chores/${choreId}/execute`, body), routeContext({ choreId })),
  );

describe("POST /api/chores/{choreId}/execute", () => {
  it("tracks an execution now, by the current user, and returns the chores_log row", async () => {
    const ctx = as();
    const { status, body } = await execute("2");
    expect(status).toBe(200);
    expect(body).toMatchObject({
      id: 12,
      chore_id: 2,
      tracked_time: "2026-01-15 12:00:00",
      done_by_user_id: 1,
      skipped: 0,
      undone: 0,
    });
    // who-least-did-first over 1,2,3,4: admin now has one execution, carol none.
    const chore = await createRepository(ctx).findById("chores", 2);
    expect(chore?.next_execution_assigned_to_user_id).toBe(4);
    await fx.reseed();
  });

  it("takes tracked_time, done_by and skipped from the body", async () => {
    as();
    const { status, body } = await execute("3", {
      tracked_time: "2026-01-14 18:30:00",
      done_by: "3",
      skipped: "true",
    });
    expect(status).toBe(200);
    // track_date_only: the time is cut to midnight.
    expect(body).toMatchObject({
      chore_id: 3,
      tracked_time: "2026-01-14 00:00:00",
      done_by_user_id: 3,
      skipped: 1,
    });
    await fx.reseed();
  });

  it("ignores a tracked_time that is not an ISO date or date-time", async () => {
    as();
    const { body } = await execute("2", { tracked_time: "2026-02-30 10:00:00" });
    expect(body).toMatchObject({ tracked_time: "2026-01-15 12:00:00" });
    await fx.reseed();
  });

  it("answers 400 for service errors", async () => {
    as();
    expect(await execute("999")).toEqual({
      status: 400,
      body: { error_message: "Chore does not exist" },
    });
    expect(await execute("2", { done_by: 99 })).toEqual({
      status: 400,
      body: { error_message: "User does not exist" },
    });
    expect(await execute("2", { done_by: "abc" })).toEqual({
      status: 400,
      body: { error_message: "User does not exist" },
    });
    expect(await execute("1", { skipped: true })).toEqual({
      status: 400,
      body: { error_message: "Chores without a schedule can't be skipped" },
    });
  });

  it("answers 403 without CHORE_TRACK_EXECUTION", async () => {
    as([]);
    expect(await execute("2")).toEqual({
      status: 403,
      body: { error_message: "Permission missing: CHORE_TRACK_EXECUTION" },
    });
  });
});
