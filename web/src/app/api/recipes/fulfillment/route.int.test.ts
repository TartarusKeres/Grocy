// Owner WP: P3-08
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

const list = async (query = "") =>
  read(await GET(apiRequest("GET", `/recipes/fulfillment${query}`), routeContext({})));

type Row = { recipe_id: number; need_fulfilled: number };

describe("GET /api/recipes/fulfillment", () => {
  it("returns every recipes_resolved row (no permission needed)", async () => {
    as([]);
    const { status, body } = await list();
    expect(status).toBe(200);
    expect(body).toHaveLength(15);
  });

  // Deviation (decision `p3-08-recipes-api`): legacy compares the untyped view columns with the
  // text query value (SQLite affinity), so `need_fulfilled=1` matches nothing there.
  it("filters numerically, orders and limits like the generic query parameters", async () => {
    as();
    const { body } = await list("?query[]=need_fulfilled=1&order=recipe_id:desc");
    expect((body as Row[]).map((r) => r.recipe_id)).toEqual([5, 4, -5, -11]);
    const limited = await list("?order=recipe_id&limit=2&offset=1");
    expect((limited.body as Row[]).map((r) => r.recipe_id)).toEqual([-14, -13]);
  });

  it("answers 400 for an invalid sort order", async () => {
    as();
    expect(await list("?order=recipe_id:up")).toEqual({
      status: 400,
      body: { error_message: "Invalid sort order up" },
    });
  });
});
