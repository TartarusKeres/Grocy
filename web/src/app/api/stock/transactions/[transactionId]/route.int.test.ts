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

const transaction = async (transactionId: string) =>
  read(
    await GET(
      apiRequest("GET", `/stock/transactions/${transactionId}`),
      routeContext({ transactionId }),
    ),
  );

describe("GET /api/stock/transactions/{transactionId}", () => {
  it("returns every stock_log row of the transaction", async () => {
    as();
    const { status, body } = await transaction("6968d6c009754");
    expect(status).toBe(200);
    const rows = body as { id: number; transaction_id: string }[];
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.transaction_id === "6968d6c009754")).toBe(true);
    expect(rows[0]!.id).toBeLessThan(rows[1]!.id);
  });

  it("answers 400 for an unknown transaction", async () => {
    as();
    expect(await transaction("nope")).toEqual({
      status: 400,
      body: { error_message: "No transaction was found by the given transaction id" },
    });
  });
});
