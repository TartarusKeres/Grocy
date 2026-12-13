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

const { GET, PUT } = await import("./route");

const get = async (entryId: string) =>
  read(await GET(apiRequest("GET", `/stock/entry/${entryId}`), routeContext({ entryId })));
const put = async (entryId: string, body: unknown) =>
  read(await PUT(apiRequest("PUT", `/stock/entry/${entryId}`, body), routeContext({ entryId })));

describe("GET /api/stock/entry/{entryId}", () => {
  it("returns the stock row", async () => {
    as();
    expect(await get("1")).toEqual({
      status: 200,
      body: {
        id: 1,
        product_id: 1,
        amount: 1000,
        best_before_date: "2026-01-25",
        purchased_date: "2025-12-16",
        stock_id: "6968d6c007d82",
        price: 0.99,
        open: 0,
        opened_date: null,
        row_created_timestamp: "2026-01-15 12:00:00",
        location_id: 2,
        shopping_location_id: 1,
        note: null,
      },
    });
  });

  it.each(["999999", "abc"])("answers null for %s", async (id) => {
    as();
    expect(await get(id)).toEqual({ status: 200, body: null });
  });
});

describe("PUT /api/stock/entry/{entryId}", () => {
  it("edits the entry and returns the transaction rows (legacy oracle output)", async () => {
    as();
    const { status, body } = await put("1", {
      amount: "2",
      best_before_date: "2026-02-30",
      price: "abc",
      location_id: "3",
      open: true,
      purchased_date: "2026-01-01",
      note: null,
    });
    expect(status).toBe(200);
    const rows = body as Record<string, unknown>[];
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      product_id: 1,
      amount: 1000,
      best_before_date: "2026-01-25",
      transaction_type: "stock-edit-old",
      price: 0.99,
      location_id: 2,
      shopping_location_id: 1,
      stock_row_id: 1,
    });
    expect(rows[1]).toMatchObject({
      product_id: 1,
      amount: 2,
      best_before_date: null,
      purchased_date: "2026-01-01",
      transaction_type: "stock-edit-new",
      price: null,
      opened_date: "2026-01-15",
      location_id: 3,
      shopping_location_id: null,
      stock_row_id: 1,
      note: null,
    });
    expect(rows[0]!.transaction_id).toBe(rows[1]!.transaction_id);
    expect((await get("1")).body).toMatchObject({ amount: 2, location_id: 3, open: 1 });
    await fx.reseed();
  });

  it("requires an amount", async () => {
    as();
    expect(await put("1", {})).toEqual({
      status: 400,
      body: { error_message: "An amount is required" },
    });
  });

  it.each(["999999", "abc"])("answers 400 for entry %s", async (id) => {
    as();
    expect(await put(id, { amount: 1, open: false })).toEqual({
      status: 400,
      body: { error_message: "Stock does not exist" },
    });
  });

  it("needs STOCK_EDIT", async () => {
    as([]);
    expect((await put("1", { amount: 1 })).status).toBe(403);
  });
});
