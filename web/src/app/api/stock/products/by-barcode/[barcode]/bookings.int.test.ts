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

const routes = {
  add: (await import("./add/route")).POST,
  consume: (await import("./consume/route")).POST,
  transfer: (await import("./transfer/route")).POST,
  inventory: (await import("./inventory/route")).POST,
  open: (await import("./open/route")).POST,
};
type Operation = keyof typeof routes;

const book = async (operation: Operation, barcode: string, body: unknown = {}) =>
  read(
    await routes[operation](
      apiRequest(
        "POST",
        `/stock/products/by-barcode/${encodeURIComponent(barcode)}/${operation}`,
        body,
      ),
      routeContext({ barcode }),
    ),
  );
const rows = (r: { body: unknown }) => r.body as Record<string, unknown>[];

describe("POST /api/stock/products/by-barcode/{barcode}/*", () => {
  it("adds by barcode, ignoring ASCII case", async () => {
    const res = await book("add", "flour-1kg", { amount: 500 });
    expect(res.status).toBe(200);
    expect(rows(res)).toEqual([expect.objectContaining({ product_id: 8, amount: 500 })]);
  });

  it("does inventory by product grocycode", async () => {
    const res = await book("inventory", "grcy:p:5", { new_amount: 2 });
    expect(rows(res)).toEqual([expect.objectContaining({ product_id: 5, amount: 1 })]);
  });

  it("consumes the stock entry of a stock entry grocycode", async () => {
    const res = await book("consume", "grcy:p:13:6968d6c008da6", { amount: 1 });
    expect(rows(res)).toEqual([
      expect.objectContaining({ product_id: 13, stock_id: "6968d6c008da6" }),
    ]);
  });

  it("overrides the body's stock_entry_id with the grocycode's", async () => {
    const res = await book("open", "grcy:p:1:6968d6c007d82", {
      amount: 100,
      stock_entry_id: "6968d6c009419",
    });
    expect(rows(res)).toEqual([expect.objectContaining({ stock_id: "6968d6c007d82" })]);
  });

  it("keeps the body's stock_entry_id for a plain barcode", async () => {
    const res = await book("consume", "4000000000031", {
      amount: 1,
      stock_entry_id: "6968d6c008846",
    });
    expect(rows(res)).toEqual([
      expect.objectContaining({ product_id: 10, stock_id: "6968d6c008846" }),
    ]);
  });

  it("transfers the stock entry of a stock entry grocycode", async () => {
    const res = await book("transfer", "grcy:p:11:6968d6c008a6c", {
      amount: 100,
      location_id_from: 2,
      location_id_to: 4,
    });
    expect(res.status).toBe(200);
    expect(rows(res).map((r) => r.stock_id)).toEqual(["6968d6c008a6c", "6968d6c008a6c"]);
  });

  it.each([
    ["unknown", "No product with barcode unknown found"],
    ["grcy:c:1", "Invalid Grocycode"],
  ])("answers 400 for barcode %s", async (barcode, message) => {
    expect(await book("consume", barcode, { amount: 1 })).toEqual({
      status: 400,
      body: { error_message: message },
    });
  });

  it("validates the body like the by-id action", async () => {
    expect(await book("add", "FLOUR-1KG")).toEqual({
      status: 400,
      body: { error_message: "An amount is required" },
    });
  });

  it.each([
    ["add", PERMISSION.STOCK_PURCHASE],
    ["consume", PERMISSION.STOCK_CONSUME],
    ["transfer", PERMISSION.STOCK_TRANSFER],
    ["inventory", PERMISSION.STOCK_INVENTORY],
    ["open", PERMISSION.STOCK_OPEN],
  ] as const)("%s needs %s after the barcode is resolved", async (operation, permission) => {
    without(permission);
    expect(await book(operation, "FLOUR-1KG", { amount: 1 })).toEqual({
      status: 403,
      body: { error_message: `Permission missing: ${permission}` },
    });
  });
});
