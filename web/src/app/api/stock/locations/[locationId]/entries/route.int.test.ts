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

const entries = async (locationId: string, query = "") =>
  read(
    await GET(
      apiRequest("GET", `/stock/locations/${locationId}/entries${query}`),
      routeContext({ locationId }),
    ),
  );

describe("GET /api/stock/locations/{locationId}/entries", () => {
  it("returns the stock rows of the location, filterable", async () => {
    as();
    const { status, body } = await entries("2");
    expect(status).toBe(200);
    const rows = body as { location_id: number; product_id: number }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.location_id === 2)).toBe(true);
    const milk = (await entries("2", "?query[]=product_id=1")).body as typeof rows;
    expect(milk.length).toBeGreaterThan(0);
    expect(milk.every((r) => r.product_id === 1)).toBe(true);
  });

  it.each(["999", "6", "abc"])("answers 400 for %s", async (id) => {
    as();
    expect(await entries(id)).toEqual({
      status: 400,
      body: { error_message: "Location does not exist" },
    });
  });
});
