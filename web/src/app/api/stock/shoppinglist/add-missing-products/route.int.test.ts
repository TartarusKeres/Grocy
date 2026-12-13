// Owner WP: P2-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { apiRequest, items, read } from "@/server/services/shopping-list/testing";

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
const call = async (path: string, body?: unknown) =>
  read(
    await POST(apiRequest("POST", `/stock/shoppinglist/${path}`, body), {
      params: Promise.resolve({}),
    }),
  );

describe("POST /api/stock/shoppinglist/add-missing-products", () => {
  it("raises amounts below the missing amount and adds absent products", async () => {
    const ctx = as();
    const repo = createRepository(ctx, { raw: true });
    await repo.update("shopping_list", { id: 1 }, { amount: 5 }); // Cheese, missing 300
    await repo.delete("shopping_list", { id: 2 }); // Tomatoes, missing 1
    expect(await call("add-missing-products", { list_id: 3 })).toEqual({ status: 204, body: null });
    const all = await items(ctx);
    // Cheese moves to list 3 with the missing amount; Tomatoes is added with its purchase unit;
    // Sparkling water (6 on list 1 and 12 on list 2) stays: the first row already has 6.
    expect(all.find((r) => r[0] === 2)).toEqual([2, 300, 4, 3, 0, null]);
    expect(all.filter((r) => r[0] === 15)).toEqual([[15, 1, 2, 3, 0, null]]);
    expect(all.filter((r) => r[0] === 17).map((r) => r[1])).toEqual([6, 12]);
    await fx.reseed();
  });

  it("defaults to list 1 and changes nothing when everything is listed", async () => {
    const ctx = as();
    const before = await items(ctx);
    expect((await call("add-missing-products", {})).status).toBe(204);
    expect(await items(ctx)).toEqual(before);
  });

  it("rejects an unknown list and a missing permission", async () => {
    as();
    expect(await call("add-missing-products", { list_id: 99 })).toEqual({
      status: 400,
      body: { error_message: "Shopping list does not exist" },
    });
    as([]);
    expect((await call("add-missing-products", {})).status).toBe(403);
  });
});
