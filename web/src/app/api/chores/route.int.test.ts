// Owner WP: P3-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");
const current = async (query = "") =>
  read(await GET(apiRequest("GET", `/chores${query}`), routeContext()));

describe("GET /api/chores", () => {
  it("returns chores_current rows with the assigned user", async () => {
    as([]);
    const { status, body } = await current();
    expect(status).toBe(200);
    const rows = body as Record<string, unknown>[];
    expect(rows.map((r) => r.chore_id)).toEqual([1, 2, 3, 4, 5, 6, 7]); // chore 8 is inactive
    expect(rows.find((r) => r.chore_id === 3)).toMatchObject({
      chore_name: "Wash dishes",
      next_execution_assigned_to_user_id: 4,
      next_execution_assigned_user: { id: 4, username: "carol" },
    });
    expect(rows.find((r) => r.chore_id === 1)).toMatchObject({
      next_execution_assigned_user: null,
    });
  });

  it("applies the legacy query filters", async () => {
    as();
    const { body } = await current("?query%5B%5D=chore_id%3E5&order=chore_id%3Adesc&limit=2");
    expect((body as { chore_id: number }[]).map((r) => r.chore_id)).toEqual([7, 6]);
  });
});
