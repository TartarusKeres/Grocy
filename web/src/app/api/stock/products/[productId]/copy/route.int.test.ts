// Owner WP: P3-05
import { beforeEach, describe, expect, it, vi } from "vitest";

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
const without = (permission: string) =>
  as(Object.values(PERMISSION).filter((p) => p !== permission));

beforeEach(async () => {
  await fx.reseed();
  as();
});

const { POST } = await import("./route");

const copy = async (productId: string) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/copy`),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/copy", () => {
  it("answers the new product id", async () => {
    expect(await copy("5")).toEqual({ status: 200, body: { created_object_id: 21 } });
  });

  it.each([
    ["abc", "Provided {productId} is not a valid integer"],
    ["999", "Product does not exist"],
  ])("answers 400 for %s", async (id, message) => {
    expect(await copy(id)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("needs STOCK_EDIT", async () => {
    without(PERMISSION.STOCK_EDIT);
    expect((await copy("5")).status).toBe(403);
  });
});
