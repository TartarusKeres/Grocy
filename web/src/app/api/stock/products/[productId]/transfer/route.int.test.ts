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

const transfer = async (productId: string, body: unknown = {}) =>
  read(
    await POST(
      apiRequest("POST", `/stock/products/${productId}/transfer`, body),
      routeContext({ productId }),
    ),
  );

describe("POST /api/stock/products/{productId}/transfer", () => {
  it("logs a transfer_from/transfer_to pair", async () => {
    const { status, body } = await transfer("18", {
      amount: 1,
      location_id_from: 3,
      location_id_to: "2",
    });
    expect(status).toBe(200);
    expect(body).toEqual([
      expect.objectContaining({ transaction_type: "transfer_from", amount: -1, location_id: 3 }),
      expect.objectContaining({ transaction_type: "transfer_to", amount: 1, location_id: 2 }),
    ]);
  });

  it.each([
    [{}, "An amount is required"],
    [{ amount: 1 }, "A transfer from location is required"],
    [{ amount: 1, location_id_from: 3 }, "A transfer to location is required"],
    [{ amount: 1, location_id_from: 6, location_id_to: 2 }, "Source location does not exist"],
  ])("answers 400 for %j", async (body, message) => {
    expect(await transfer("18", body)).toEqual({ status: 400, body: { error_message: message } });
  });

  it("needs STOCK_TRANSFER", async () => {
    without(PERMISSION.STOCK_TRANSFER);
    const body = { amount: 1, location_id_from: 3, location_id_to: 2 };
    expect((await transfer("18", body)).status).toBe(403);
  });
});
