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

describe("POST /api/stock/shoppinglist/remove-product", () => {
  it("lowers the amount, then deletes the item below the smallest amount", async () => {
    const ctx = as();
    expect(await call("remove-product", { product_id: 2, product_amount: 100 })).toEqual({
      status: 204,
      body: null,
    });
    expect((await items(ctx)).find((r) => r[0] === 2)?.[1]).toBe(200);
    expect((await call("remove-product", { product_id: 2, product_amount: 199.99995 })).status).toBe(
      204,
    );
    expect((await items(ctx)).some((r) => r[0] === 2)).toBe(false);
    await fx.reseed();
  });

  it("matches the product on any list (legacy) and ignores unlisted products", async () => {
    const ctx = as();
    // Beer is only on list 2; list_id 1 still removes it.
    expect((await call("remove-product", { product_id: 10, product_amount: 2 })).status).toBe(204);
    expect((await items(ctx)).some((r) => r[0] === 10)).toBe(false);
    expect((await call("remove-product", { product_id: 5 })).status).toBe(204);
    await fx.reseed();
  });

  it("validates like legacy", async () => {
    as();
    expect((await call("remove-product", { product_amount: 1 })).body).toEqual({
      error_message: "No product id was supplied",
    });
    expect((await call("remove-product", { product_id: 2, list_id: 8 })).body).toEqual({
      error_message: "Shopping list does not exist",
    });
    as([PERMISSION.SHOPPINGLIST_ITEMS_ADD]);
    expect((await call("remove-product", { product_id: 2 })).status).toBe(403);
  });
});
