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

const openProduct = async (productId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/open`, body),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/open", () => {
  it("opens and answers the stock_log rows", async () => {
    const { status, body } = await openProduct("1", {
      amount: 100,
      stock_entry_id: "6968d6c007d82",
    });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({
        product_id: 1,
        amount: 100,
        transaction_type: "product-opened",
        stock_id: "6968d6c007d82",
      }),
    ]);
  });

  it.each([
    [{}, "An amount is required"],
    [
      { amount: 5000 },
      "Amount to be opened cannot be > current unopened stock amount (if supplied, at the desired location)",
    ],
  ])("answers 400 for %j", async (body, message) => {
    expect(await openProduct("1", body)).toEqual({
      status: 400,
      body: { error_message: message },
    });
  });

  it("needs STOCK_OPEN", async () => {
    without(PERMISSION.STOCK_OPEN);
    expect((await openProduct("1", { amount: 1 })).status).toBe(403);
  });
});
