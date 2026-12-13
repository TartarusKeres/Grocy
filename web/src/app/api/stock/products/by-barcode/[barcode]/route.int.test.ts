// Owner WP: P3-04
import { describe, expect, it, vi } from "vitest";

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

const { GET } = await import("./route");

const byBarcode = async (barcode: string) =>
  read(
    await GET(
      apiRequest("GET", `/stock/products/by-barcode/${encodeURIComponent(barcode)}`),
      routeContext({ barcode }),
    ),
  );

describe("GET /api/stock/products/by-barcode/{barcode}", () => {
  it.each(["4000000000017", "grcy:p:1", "grcy:p:1:6968d6c007d82"])(
    "finds the product of %s",
    async (barcode) => {
      as();
      const { status, body } = await byBarcode(barcode);
      expect(status).toBe(200);
      expect(body).toMatchObject({ product: { id: 1, name: "Milk" } });
    },
  );

  it.each([
    ["nope", "No product with barcode nope found"],
    ["GRCY:P:1", "No product with barcode GRCY:P:1 found"],
    ["grcy:c:1", "Invalid Grocycode"],
  ])("answers 400 for %s", async (barcode, message) => {
    as();
    expect(await byBarcode(barcode)).toEqual({ status: 400, body: { error_message: message } });
  });
});
