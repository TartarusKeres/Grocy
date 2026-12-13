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

describe("POST /api/stock/shoppinglist/add-product", () => {
  it("adds a new product with its purchase unit, or a given unit and note", async () => {
    const ctx = as();
    expect(await call("add-product", { product_id: 5, product_amount: 2 })).toEqual({
      status: 204,
      body: null,
    });
    expect(
      (await call("add-product", { product_id: "6", qu_id: 2, note: "Fresh", list_id: 3 })).status,
    ).toBe(204);
    expect((await items(ctx)).slice(11)).toEqual([
      [5, 2, 3, 1, 0, null],
      [6, 1, 2, 3, 0, "Fresh"],
    ]);
    await fx.reseed();
  });

  it("adds to an existing item of the same list and replaces its note", async () => {
    const ctx = as();
    expect((await call("add-product", { product_id: 1, product_amount: 3 })).status).toBe(204);
    // Milk (2, note "Low fat") becomes 5; legacy writes the (missing) note as NULL.
    expect((await items(ctx, 1)).find((r) => r[0] === 1)).toEqual([1, 5, 7, 1, 0, null]);
    await fx.reseed();
  });

  it("validates like legacy", async () => {
    as();
    expect(await call("add-product", {})).toEqual({
      status: 400,
      body: { error_message: "No product id was supplied" },
    });
    expect((await call("add-product", { product_id: 19 })).body).toEqual({
      error_message: "Product does not exist or is inactive",
    });
    expect((await call("add-product", { product_id: 1, list_id: 9 })).body).toEqual({
      error_message: "Shopping list does not exist",
    });
    as([]);
    expect((await call("add-product", { product_id: 1 })).status).toBe(403);
  });
});
