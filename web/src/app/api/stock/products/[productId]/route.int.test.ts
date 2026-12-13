// Owner WP: P3-04
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");

const details = async (productId: string) =>
  read(await GET(apiRequest("GET", `/stock/products/${productId}`), routeContext({ productId })));

describe("GET /api/stock/products/{productId}", () => {
  it("returns the product details", async () => {
    as();
    const { status, body } = await details("1");
    expect(status).toBe(200);
    expect(body).toMatchObject({ product: { id: 1, name: "Milk" }, stock_amount: 3750 });
  });

  it.each(["999", "19", "abc", "1abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await details(id)).toEqual({
      status: 400,
      body: { error_message: "Product does not exist or is inactive" },
    });
  });
});
