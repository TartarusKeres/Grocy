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
const merge = async (choreId: string, choreIdToRemove: string) =>
  read(
    await POST(
      apiRequest("POST", `/chores/${choreId}/merge/${choreIdToRemove}`, {}),
      routeContext({ choreId, choreIdToRemove }),
    ),
  );

describe("POST /api/chores/{choreIdToKeep}/merge/{choreIdToRemove}", () => {
  it("moves the executions and deletes the removed chore", async () => {
    const ctx = as();
    expect(await merge("2", "3")).toEqual({ status: 204, body: null });
    const repo = createRepository(ctx);
    expect(await repo.findById("chores", 3)).toBeNull();
    expect((await repo.find("chores_log", { chore_id: 2 })).map((r) => r.id).sort()).toEqual([
      1, 2, 3, 4,
    ]);
    await fx.reseed();
  });

  it.each([
    ["abc", "3", "Provided {choreIdToKeep} or {choreIdToRemove} is not a valid integer"],
    ["2", "03", "Provided {choreIdToKeep} or {choreIdToRemove} is not a valid integer"],
    ["999", "3", "$choreIdToKeep does not exist or is inactive"],
    ["2", "999", "$choreIdToRemove does not exist or is inactive"],
    ["2", "2", "$choreIdToKeep cannot equal $choreIdToRemove"],
  ])("answers 400 for %s/%s", async (keep, remove, message) => {
    as();
    expect(await merge(keep, remove)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("answers 403 without MASTER_DATA_EDIT", async () => {
    as([]);
    expect((await merge("2", "3")).status).toBe(403);
  });
});
