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
const calculate = async (body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", "/chores/executions/calculate-next-assignments", body),
      routeContext(),
    ),
  );

const assigned = async (ctx: RequestContext) =>
  (await createRepository(ctx).find("chores", {}))
    .sort((a, b) => a.id - b.id)
    .map((c) => [c.id, c.next_execution_assigned_to_user_id]);

describe("POST /api/chores/executions/calculate-next-assignments", () => {
  it("recalculates one chore", async () => {
    const ctx = as([]);
    await createRepository(ctx).update(
      "chores",
      { id: 3 },
      { next_execution_assigned_to_user_id: null },
    );
    expect(await calculate({ chore_id: "3" })).toEqual({ status: 204, body: null });
    expect((await assigned(ctx)).find((r) => r[0] === 3)).toEqual([3, 4]);
    await fx.reseed();
  });

  it("recalculates every chore without chore_id (deterministic ones keep their value)", async () => {
    const ctx = as();
    const before = await assigned(ctx);
    expect(await calculate({ chore_id: "" })).toEqual({ status: 204, body: null });
    const after = await assigned(ctx);
    // Chore 4 assigns at random.
    expect(after.filter((r) => r[0] !== 4)).toEqual(before.filter((r) => r[0] !== 4));
    await fx.reseed();
  });

  it("answers 400 for an unknown chore", async () => {
    as();
    expect(await calculate({ chore_id: 999 })).toEqual({
      status: 400,
      body: { error_message: "Chore does not exist" },
    });
  });
});
