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

const add = async (productId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/add`, body),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/add", () => {
  it("purchases and answers the transaction's stock_log rows", async () => {
    const { status, body } = await add("5", {
      amount: 2,
      price: "1.5",
      best_before_date: "2026-02-01",
    });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({
        product_id: 5,
        amount: 2,
        transaction_type: "purchase",
        best_before_date: "2026-02-01",
        purchased_date: "2026-01-15",
        price: 1.5,
        undone: 0,
      }),
    ]);
  });

  it("ignores invalid dates, non-numeric ids and keeps the note", async () => {
    const { status, body } = await add("5", {
      amount: "1",
      best_before_date: "2026-02-30",
      purchased_date: "yesterday",
      location_id: "fridge",
      price: "cheap",
      note: "<b>bold</b>",
    });
    expect(status).toBe(200);
    const [row] = body as Record<string, unknown>[];
    expect(row).toMatchObject({
      amount: 1,
      purchased_date: "2026-01-15",
      location_id: 4,
      price: null,
      note: "<b>bold</b>",
    });
    expect(row?.best_before_date).not.toBe("2026-02-30");
  });

  it("passes the transaction type", async () => {
    const { body } = await add("5", { amount: 1, transaction_type: "self-production" });
    expect(body).toEqual([expect.objectContaining({ transaction_type: "self-production" })]);
  });

  it.each([
    [{}, "An amount is required"],
    [
      { amount: "lots" },
      "StockService::AddProduct(): Argument #2 ($amount) must be of type float, string given",
    ],
    [{ amount: 1, transaction_type: "consume" }, expect.any(String)],
  ])("answers 400 for %j", async (body, message) => {
    expect(await add("5", body)).toEqual({ status: 400, body: { error_message: message } });
  });

  it.each(["999", "19", "abc"])("answers 400 for product %s", async (id) => {
    expect(await add(id, { amount: 1 })).toEqual({
      status: 400,
      body: { error_message: "Product does not exist or is inactive" },
    });
  });

  it("needs STOCK_PURCHASE", async () => {
    without(PERMISSION.STOCK_PURCHASE);
    expect((await add("5", { amount: 1 })).status).toBe(403);
  });
});
