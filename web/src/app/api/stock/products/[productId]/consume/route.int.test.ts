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

const consume = async (productId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/consume`, body),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/consume", () => {
  it("consumes in use order and answers the stock_log rows", async () => {
    const { status, body } = await consume("13", { amount: 3 });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({
        product_id: 13,
        amount: -2,
        stock_id: "6968d6c008c93",
        transaction_type: "consume",
      }),
      expect.objectContaining({
        product_id: 13,
        amount: -1,
        stock_id: "6968d6c008da6",
        transaction_type: "consume",
      }),
    ]);
  });

  it("targets a stock entry, marks spoiled and keeps the transaction type quirk", async () => {
    const { status, body } = await consume("13", {
      amount: 1,
      stock_entry_id: "6968d6c008da6",
      spoiled: true,
      transaction_type: "inventory-correction",
    });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({
        stock_id: "6968d6c008da6",
        spoiled: 1,
        transaction_type: "consume",
      }),
    ]);
  });

  it("filters by location", async () => {
    const { body } = await consume("18", { amount: 1, location_id: "3" });
    expect(body).toEqual([expect.objectContaining({ location_id: 3, stock_id: "6968d6c009305" })]);
  });

  it.each([
    [{}, "An amount is required"],
    [{ amount: 0 }, "Amount can't be <= 0"],
    [{ amount: 1, location_id: 6 }, "Location does not exist"],
  ])("answers 400 for %j", async (body, message) => {
    expect(await consume("13", body)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("answers 400 when there is not enough stock", async () => {
    expect((await consume("13", { amount: 100 })).status).toBe(400);
  });

  it("needs STOCK_CONSUME", async () => {
    without(PERMISSION.STOCK_CONSUME);
    expect((await consume("13", { amount: 1 })).status).toBe(403);
  });
});
