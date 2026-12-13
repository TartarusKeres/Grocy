// Owner WP: P3-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../../tests/helpers";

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
const undo = async (executionId: string) =>
  read(
    await POST(
      apiRequest("POST", `/chores/executions/${executionId}/undo`, {}),
      routeContext({ executionId }),
    ),
  );

describe("POST /api/chores/executions/{executionId}/undo", () => {
  it("marks the execution undone", async () => {
    const ctx = as();
    expect(await undo("2")).toEqual({ status: 204, body: null });
    expect(await createRepository(ctx).findById("chores_log", 2)).toMatchObject({
      undone: 1,
      undone_timestamp: "2026-01-15 12:00:00",
    });
    await fx.reseed();
  });

  it.each(["10", "999", "abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await undo(id)).toEqual({
      status: 400,
      body: { error_message: "Execution does not exist or was already undone" },
    });
  });

  it("answers 403 without CHORE_UNDO_EXECUTION", async () => {
    as([]);
    expect(await undo("2")).toEqual({
      status: 403,
      body: { error_message: "Permission missing: CHORE_UNDO_EXECUTION" },
    });
  });
});
