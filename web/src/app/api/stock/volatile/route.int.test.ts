// Owner WP: P3-04
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
};

const { GET } = await import("./route");

const volatile = async (query = "") =>
  read(await GET(apiRequest("GET", `/stock/volatile${query}`), routeContext()));

type Volatile = Record<
  "due_products" | "overdue_products" | "expired_products" | "missing_products",
  { product_id?: number; id?: number }[]
>;

describe("GET /api/stock/volatile", () => {
  it("returns the four lists", async () => {
    as();
    const { status, body } = await volatile();
    expect(status).toBe(200);
    const v = body as Volatile;
    expect(Object.keys(v)).toEqual([
      "due_products",
      "overdue_products",
      "expired_products",
      "missing_products",
    ]);
    expect(v.due_products.map((r) => r.product_id)).toContain(1);
  });

  it("uses due_soon_days only when it is a non-empty number", async () => {
    as();
    const def = (await volatile()).body as Volatile;
    expect((await volatile("?due_soon_days=abc")).body).toEqual(def);
    expect((await volatile("?due_soon_days=0")).body).toEqual(def);
    const wide = (await volatile("?due_soon_days=400")).body as Volatile;
    expect(wide.due_products.length).toBeGreaterThan(def.due_products.length);
    const none = (await volatile("?due_soon_days=-400")).body as Volatile;
    expect(none.due_products).toEqual([]);
  });
});
