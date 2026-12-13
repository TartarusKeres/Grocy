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

describe("POST /api/stock/shoppinglist/add-overdue-products", () => {
  it("adds one of each overdue product not on any list", async () => {
    const ctx = as();
    expect(await call("add-overdue-products", { list_id: 2 })).toEqual({ status: 204, body: null });
    // Overdue before today (legacy GetDueProducts(-1)): Cheese (already listed), Cheddar, Eggs.
    expect((await items(ctx, 2)).slice(2)).toEqual([
      [4, 1, 4, 2, 0, null],
      [13, 1, 13, 2, 0, null],
    ]);
    await fx.reseed();
  });

  it("rejects an unknown list and a missing permission", async () => {
    as();
    expect((await call("add-overdue-products", { list_id: 42 })).body).toEqual({
      error_message: "Shopping list does not exist",
    });
    as([]);
    expect((await call("add-overdue-products", {})).status).toBe(403);
  });
});
