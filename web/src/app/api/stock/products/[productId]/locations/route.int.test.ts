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

const locations = async (productId: string, query = "") =>
  read(
    await GET(
      apiRequest("GET", `/stock/products/${productId}/locations${query}`),
      routeContext({ productId }),
    ),
  );

describe("GET /api/stock/products/{productId}/locations", () => {
  it("returns the locations holding the product", async () => {
    as();
    const { status, body } = await locations("1");
    expect(status).toBe(200);
    const rows = body as { product_id: number; location_id: number }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.product_id === 1)).toBe(true);
  });

  it("includes sub products only when asked", async () => {
    as();
    const all = (await locations("2", "?include_sub_products=true")).body as {
      product_id: number;
    }[];
    expect(all.some((r) => r.product_id !== 2)).toBe(true);
  });

  it("returns [] for an unknown product and 400 for a non-numeric id", async () => {
    as();
    expect(await locations("999")).toEqual({ status: 200, body: [] });
    expect((await locations("x")).status).toBe(400);
  });
});
