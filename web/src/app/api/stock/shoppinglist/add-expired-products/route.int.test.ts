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

describe("POST /api/stock/shoppinglist/add-expired-products", () => {
  it("adds one of each expired product not on any list", async () => {
    const ctx = as();
    expect(await call("add-expired-products", {})).toEqual({ status: 204, body: null });
    // Only Eggs (due type 2, best before 2026-01-12) is expired.
    expect((await items(ctx, 1)).at(-1)).toEqual([13, 1, 13, 1, 0, null]);
    expect((await items(ctx)).length).toBe(12);
    await fx.reseed();
  });

  it("rejects an unknown list and a missing permission", async () => {
    as();
    expect((await call("add-expired-products", { list_id: "7" })).status).toBe(400);
    as([PERMISSION.SHOPPINGLIST_ITEMS_DELETE]);
    expect((await call("add-expired-products", {})).status).toBe(403);
  });
});
