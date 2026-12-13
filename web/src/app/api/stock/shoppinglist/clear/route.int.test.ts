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
  read(await POST(apiRequest("POST", `/stock/shoppinglist/${path}`, body), { params: Promise.resolve({}) }));

describe("POST /api/stock/shoppinglist/clear", () => {
  it("removes only done items with done_only", async () => {
    const ctx = as();
    expect(await call("clear", { done_only: true })).toEqual({ status: 204, body: null });
    expect((await items(ctx, 1)).map((r) => r[0])).toEqual([2, 15, 17, 20, 1, 8, null]);
    await fx.reseed();
  });

  it("removes every item of a list", async () => {
    const ctx = as();
    expect((await call("clear", { list_id: 2, done_only: "false" })).status).toBe(204);
    expect(await items(ctx, 2)).toEqual([]);
    expect((await items(ctx)).length).toBe(9);
    await fx.reseed();
  });

  it("rejects an unknown list and a missing permission", async () => {
    as();
    expect((await call("clear", { list_id: 5 })).body).toEqual({
      error_message: "Shopping list does not exist",
    });
    as([PERMISSION.SHOPPINGLIST_ITEMS_ADD]);
    expect((await call("clear", {})).status).toBe(403);
  });
});
