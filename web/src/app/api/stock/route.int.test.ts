// Owner WP: P3-04
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");

describe("GET /api/stock", () => {
  it("lists current stock with the product row, one row per product", async () => {
    as();
    const { status, body } = await read(await GET(apiRequest("GET", "/stock"), routeContext()));
    expect(status).toBe(200);
    const rows = body as { product_id: number; product: { id: number; name: string } }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(new Set(rows.map((r) => r.product_id)).size).toBe(rows.length);
    const milk = rows.find((r) => r.product_id === 1);
    expect(milk).toMatchObject({ amount: 3750, value: 4087.5, product: { id: 1, name: "Milk" } });
  });
});
