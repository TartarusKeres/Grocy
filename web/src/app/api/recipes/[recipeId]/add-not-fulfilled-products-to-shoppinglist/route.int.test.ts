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

const add = async (recipeId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/recipes/${recipeId}/add-not-fulfilled-products-to-shoppinglist`, body),
      routeContext({ recipeId }),
    ),
  );

/** Shopping list item 2 (product 15, the one recipe 3 misses) as [product_id, amount]. */
const item2 = async () => {
  const row = await createRepository(fx.context(), { raw: true }).findById("shopping_list", 2);
  return [row?.product_id, row?.amount];
};

describe("POST /api/recipes/{recipeId}/add-not-fulfilled-products-to-shoppinglist", () => {
  beforeEach(async () => {
    await fx.reseed();
  });

  it("adds the missing amounts and answers 204", async () => {
    as();
    expect(await add("3")).toEqual({ status: 204, body: null });
    expect(await item2()).toEqual([15, 13]);
  });

  it.each([[{ excludedProductIds: [15] }], [{ excludedProductIds: ["15"] }]])(
    "skips excluded products (%j)",
    async (body) => {
      as();
      expect((await add("3", body)).status).toBe(204);
      expect(await item2()).toEqual([15, 1]);
    },
  );

  it("a null excludedProductIds excludes nothing", async () => {
    as();
    expect((await add("3", { excludedProductIds: null })).status).toBe(204);
    expect(await item2()).toEqual([15, 13]);
  });

  it("answers 400 for a non-array excludedProductIds", async () => {
    as();
    expect(await add("3", { excludedProductIds: 15 })).toEqual({
      status: 400,
      body: { error_message: "excludedProductIds must be an array" },
    });
    expect(await item2()).toEqual([15, 1]);
  });

  it.each(["99", "abc"])("an unknown recipe (%s) is a no-op", async (id) => {
    as();
    expect(await add(id)).toEqual({ status: 204, body: null });
    expect(await item2()).toEqual([15, 1]);
  });

  it("needs SHOPPINGLIST_ITEMS_ADD", async () => {
    as([PERMISSION.STOCK_CONSUME]);
    expect((await add("3")).status).toBe(403);
    expect(await item2()).toEqual([15, 1]);
  });
});
