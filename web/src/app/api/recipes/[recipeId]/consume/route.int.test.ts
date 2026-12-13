// Owner WP: P3-08
import { beforeEach, describe, expect, it, vi } from "vitest";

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
};

const { POST } = await import("./route");

const consume = async (recipeId: string) =>
  read(
    await POST(apiRequest("POST", `/recipes/${recipeId}/consume`, {}), routeContext({ recipeId })),
  );

const newLog = async () =>
  createRepository(fx.context(), { raw: true }).find("stock_log", { id: { $gt: 52 } });

describe("POST /api/recipes/{recipeId}/consume", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("consumes the recipe and answers 204", async () => {
    as();
    expect(await consume("1")).toEqual({ status: 204, body: null });
    const log = await newLog();
    expect(log.length).toBeGreaterThan(0);
    expect(log.filter((r) => r.recipe_id === 1).length).toBeGreaterThan(0);
  });

  it("answers 400 with the legacy stock error and rolls back", async () => {
    as();
    const { status, body } = await consume("3");
    expect(status).toBe(400);
    expect((body as { error_message: string }).error_message).toMatch(
      /^Amount to be consumed cannot be > current unopened stock amount/,
    );
    expect(await newLog()).toEqual([]);
  });

  it.each(["99", "abc"])("answers 400 for recipe %s", async (id) => {
    as();
    expect(await consume(id)).toEqual({
      status: 400,
      body: { error_message: "Recipe does not exist" },
    });
  });

  it("needs STOCK_CONSUME", async () => {
    as([PERMISSION.SHOPPINGLIST_ITEMS_ADD]);
    expect((await consume("1")).status).toBe(403);
    expect(await newLog()).toEqual([]);
  });
});
