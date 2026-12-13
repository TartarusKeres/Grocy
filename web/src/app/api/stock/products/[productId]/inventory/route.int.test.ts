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

const inventory = async (productId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/inventory`, body),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/inventory", () => {
  it("books the difference as an inventory correction (more)", async () => {
    const { status, body } = await inventory("5", {
      new_amount: 3,
      best_before_date: "2026-12-01",
    });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({
        transaction_type: "inventory-correction",
        amount: 2,
        best_before_date: "2026-12-01",
      }),
    ]);
  });

  it("books the difference as an inventory correction (less)", async () => {
    const { body } = await inventory("13", { new_amount: "10" });
    expect(body).toEqual([
      expect.objectContaining({ transaction_type: "inventory-correction", amount: -2 }),
    ]);
  });

  it.each([
    [{}, "An new amount is required"],
    [{ new_amount: 12 }, "The new amount cannot equal the current stock amount"],
  ])("answers 400 for %j", async (body, message) => {
    expect(await inventory("13", body)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("needs STOCK_INVENTORY", async () => {
    without(PERMISSION.STOCK_INVENTORY);
    expect((await inventory("13", { new_amount: 1 })).status).toBe(403);
  });
});
