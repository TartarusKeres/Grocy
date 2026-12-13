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

const { POST: CONSUME } = await import("../../../products/[productId]/consume/route");

const consume13 = async () => {
  const res = await CONSUME(
    apiRequest("POST", "/stock/products/13/consume", { amount: 3 }),
    routeContext({ productId: "13" }),
  );
  return (await read(res)).body as { id: number; transaction_id: string }[];
};
const undo = async (transactionId: string) =>
  read(
    await POST(
      apiRequest("POST", `/stock/transactions/${transactionId}/undo`),
      routeContext({ transactionId }),
    ),
  );

describe("POST /api/stock/transactions/{transactionId}/undo", () => {
  it("undoes every booking of the transaction and answers 204", async () => {
    const rows = await consume13();
    expect(rows).toHaveLength(2);
    const transactionId = rows[0]!.transaction_id;
    expect(await undo(transactionId)).toEqual({ status: 204, body: null });
    expect(await undo(transactionId)).toEqual({
      status: 400,
      body: { error_message: "This transaction was not found or already undone" },
    });
  });

  it("answers 400 for an unknown transaction", async () => {
    expect(await undo("nope")).toEqual({
      status: 400,
      body: { error_message: "This transaction was not found or already undone" },
    });
  });

  it("needs STOCK_EDIT", async () => {
    without(PERMISSION.STOCK_EDIT);
    expect((await undo("6968d6c007d81")).status).toBe(403);
  });
});
