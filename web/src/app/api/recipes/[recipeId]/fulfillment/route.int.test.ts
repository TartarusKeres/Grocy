// Owner WP: P3-08
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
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

const { GET } = await import("./route");

const one = async (recipeId: string) =>
  read(
    await GET(apiRequest("GET", `/recipes/${recipeId}/fulfillment`), routeContext({ recipeId })),
  );

describe("GET /api/recipes/{recipeId}/fulfillment", () => {
  it("returns the recipe's recipes_resolved row (no permission needed)", async () => {
    as([]);
    const { status, body } = await one("3");
    expect(status).toBe(200);
    expect(body).toMatchObject({
      recipe_id: 3,
      need_fulfilled: 0,
      missing_products_count: 1,
      costs: 16.8425,
      costs_per_serving: 4.210625,
    });
  });

  it.each(["99", "abc"])("answers 400 for recipe %s", async (id) => {
    as();
    expect(await one(id)).toEqual({
      status: 400,
      body: { error_message: "Recipe does not exist" },
    });
  });
});
