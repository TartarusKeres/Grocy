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

const history = async (productId: string) =>
  read(
    await GET(
      apiRequest("GET", `/stock/products/${productId}/price-history`),
      routeContext({ productId }),
    ),
  );

describe("GET /api/stock/products/{productId}/price-history", () => {
  it("returns dated prices with their store", async () => {
    as();
    const { status, body } = await history("1");
    expect(status).toBe(200);
    const rows = body as { date: string; price: number; shopping_location: unknown }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toHaveProperty("shopping_location");
  });

  it.each(["999", "abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await history(id)).toEqual({
      status: 400,
      body: { error_message: "Product does not exist or is inactive" },
    });
  });
});
