// Owner WP: P3-04
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");

type Entry = { id: number; product_id: number; amount: number; open: number };
const entries = async (productId: string, query = "") =>
  read(
    await GET(
      apiRequest("GET", `/stock/products/${productId}/entries${query}`),
      routeContext({ productId }),
    ),
  );

describe("GET /api/stock/products/{productId}/entries", () => {
  it("returns the entries in consume order (opened first)", async () => {
    as();
    const { status, body } = await entries("1");
    expect(status).toBe(200);
    const rows = body as Entry[];
    expect(rows.every((r) => r.product_id === 1)).toBe(true);
    expect(rows[0]).toMatchObject({ id: 2, open: 1 });
  });

  it("includes sub products only when asked", async () => {
    as();
    const own = (await entries("2")).body as Entry[];
    const all = (await entries("2", "?include_sub_products=yes")).body as Entry[];
    expect(own.every((r) => r.product_id === 2)).toBe(true);
    expect(all.some((r) => r.product_id === 3 || r.product_id === 4)).toBe(true);
    expect((await entries("2", "?include_sub_products=no")).body).toEqual(own);
  });

  it("applies query, order and limit", async () => {
    as();
    const rows = (await entries("1", "?query[]=amount>999&order=id:desc&limit=2")).body as Entry[];
    expect(rows.length).toBeLessThanOrEqual(2);
    expect(rows.every((r) => r.amount > 999)).toBe(true);
    expect(rows.map((r) => r.id)).toEqual([...rows.map((r) => r.id)].sort((a, b) => b - a));
  });

  it("returns [] for an unknown product and 400 for a non-numeric id", async () => {
    as();
    expect(await entries("999")).toEqual({ status: 200, body: [] });
    expect((await entries("abc")).status).toBe(400);
  });
});
