// Owner WP: P3-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");
const details = async (choreId: string) =>
  read(await GET(apiRequest("GET", `/chores/${choreId}`), routeContext({ choreId })));

describe("GET /api/chores/{choreId}", () => {
  it("returns the chore details", async () => {
    as([]);
    const { status, body } = await details("3");
    expect(status).toBe(200);
    expect(body).toMatchObject({
      chore: { id: 3, name: "Wash dishes", period_type: "daily" },
      last_tracked: "2026-01-12 00:00:00",
      tracked_count: 1,
      last_done_by: { id: 2, username: "alice" },
      next_execution_assigned_user: { id: 4, username: "carol" },
    });
  });

  it.each(["999", "abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await details(id)).toEqual({
      status: 400,
      body: { error_message: "Chore does not exist" },
    });
  });
});
