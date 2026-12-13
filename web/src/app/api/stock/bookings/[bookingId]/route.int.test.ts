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

const booking = async (bookingId: string) =>
  read(await GET(apiRequest("GET", `/stock/bookings/${bookingId}`), routeContext({ bookingId })));

describe("GET /api/stock/bookings/{bookingId}", () => {
  it("returns the stock_log row", async () => {
    as();
    expect(await booking("1")).toMatchObject({
      status: 200,
      body: { id: 1, product_id: 1, transaction_type: "purchase", transaction_id: "6968d6c007d81" },
    });
  });

  it.each(["999999", "abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await booking(id)).toEqual({
      status: 400,
      body: { error_message: "Stock booking does not exist" },
    });
  });
});
