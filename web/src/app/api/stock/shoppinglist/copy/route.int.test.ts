// Owner WP: P2-09
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";
import { apiRequest, items, read } from "@/server/services/shopping-list/testing";

import { setupFixtureDatabase } from "../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const as = (permissions: string[] = Object.values(PERMISSION)) => {
  auth.ctx = fx.context({ permissions: permissions as never });
  return auth.ctx;
};
const { POST } = await import("./route");
const call = async (path: string, body?: unknown) =>
  read(
    await POST(apiRequest("POST", `/stock/shoppinglist/${path}`, body), {
      params: Promise.resolve({}),
    }),
  );

describe("POST /api/stock/shoppinglist/copy", () => {
  it("copies a list with its items", async () => {
    const ctx = as();
    expect(await call("copy", { list_id: 2 })).toEqual({
      status: 200,
      body: { created_object_id: 4 },
    });
    const list = await createRepository(ctx).findById("shopping_lists", 4);
    expect([list?.name, list?.description]).toEqual(["Copy of Weekend party", "Drinks and snacks"]);
    expect(await items(ctx, 4)).toEqual([
      [10, 2, 9, 4, 0, "Cold ones"],
      [17, 12, 8, 4, 0, null],
    ]);
    // The copy's name is taken now: a second copy hits the UNIQUE constraint (400).
    const again = await call("copy", { list_id: 2 });
    expect(again.status).toBe(400);
    await fx.reseed();
  });

  it("validates like legacy", async () => {
    as();
    expect(await call("copy", {})).toEqual({
      status: 400,
      body: { error_message: "No valid list_id was supplied" },
    });
    expect((await call("copy", { list_id: 77 })).body).toEqual({
      error_message: "Shopping list does not exist",
    });
    as([]);
    expect((await call("copy", { list_id: 1 })).status).toBe(403);
  });
});
