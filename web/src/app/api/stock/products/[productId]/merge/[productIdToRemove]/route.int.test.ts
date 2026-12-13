// Owner WP: P3-05
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../../../tests/helpers";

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

const merge = async (productId: string, productIdToRemove: string) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/merge/${productIdToRemove}`),
      routeContext({ productId, productIdToRemove }),
    ),
  );

describe("POST /api/stock/products/{productIdToKeep}/merge/{productIdToRemove}", () => {
  it("merges and answers 204", async () => {
    expect(await merge("5", "6")).toEqual({ status: 204, body: null });
    expect(await merge("5", "6")).toEqual({
      status: 400,
      body: { error_message: "$productIdToRemove does not exist or is inactive" },
    });
  });

  it.each([
    ["5", "x", "Provided {productIdToKeep} or {productIdToRemove} is not a valid integer"],
    ["05", "6", "Provided {productIdToKeep} or {productIdToRemove} is not a valid integer"],
    ["5", "5", "$productIdToKeep cannot equal $productIdToRemove"],
    ["999", "6", "$productIdToKeep does not exist or is inactive"],
    ["5", "999", "$productIdToRemove does not exist or is inactive"],
  ])("answers 400 for %s/%s", async (keep, remove, message) => {
    expect(await merge(keep, remove)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("needs STOCK_EDIT", async () => {
    without(PERMISSION.STOCK_EDIT);
    expect((await merge("5", "6")).status).toBe(403);
  });
});
