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

const copy = async (recipeId: string) =>
  read(await POST(apiRequest("POST", `/recipes/${recipeId}/copy`, {}), routeContext({ recipeId })));

describe("POST /api/recipes/{recipeId}/copy", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("copies the recipe and answers its new id (no permission needed)", async () => {
    as([]);
    expect(await copy("3")).toEqual({ status: 200, body: { created_object_id: 6 } });
    const repo = createRepository(fx.context());
    expect(await repo.findById("recipes", 6)).toMatchObject({ name: "Copy of Lasagne" });
  });

  it.each(["99", "abc"])("answers 400 for recipe %s", async (id) => {
    as();
    expect(await copy(id)).toEqual({
      status: 400,
      body: { error_message: "Recipe does not exist" },
    });
  });
});
