import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../../tests/helpers";

const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
/** Acts as user 1 with every permission (resolved ADMIN), or as `user` with only `permissions`. */
const as = (permissions?: string[], user?: { id: number; username: string }) => {
  auth.ctx = fx.context({
    permissions: (permissions ?? Object.values(PERMISSION)) as never,
    ...(user
      ? {
          user: {
            ...user,
            first_name: null,
            last_name: null,
            display_name: user.username,
            picture_file_name: null,
          },
        }
      : {}),
  });
};

const { GET, PUT, DELETE } = await import("./route");

const key = (settingKey: string) => routeContext({ settingKey });
const get = async (k: string) => read(await GET(apiRequest("GET", `/user/settings/${k}`), key(k)));

describe("/api/user/settings/{settingKey}", () => {
  it("GET returns the stored value, the default or null", async () => {
    as(["STOCK"]);
    expect(await get("stock_due_soon_days")).toEqual({ status: 200, body: { value: "7" } });
    expect(await get("night_mode")).toEqual({ status: 200, body: { value: "follow-system" } });
    expect(await get("missing")).toEqual({ status: 200, body: { value: null } });
  });

  it('PUT stores text like legacy (oracle: false → "0", 7.5 → "7.5", null → null)', async () => {
    as(["STOCK"]);
    const put = (k: string, value: unknown) =>
      PUT(apiRequest("PUT", `/user/settings/${k}`, { value }), key(k));
    expect((await put("a", false)).status).toBe(204);
    expect((await put("b", true)).status).toBe(204);
    expect((await put("c", 7.5)).status).toBe(204);
    expect((await put("d", null)).status).toBe(204);
    expect((await get("a")).body).toEqual({ value: "0" });
    expect((await get("b")).body).toEqual({ value: "1" });
    expect((await get("c")).body).toEqual({ value: "7.5" });
    expect((await get("d")).body).toEqual({ value: null });
    expect((await put("e", [1])).status).toBe(400);
  });

  it("DELETE falls back to the default", async () => {
    as(["STOCK"]);
    const res = await DELETE(
      apiRequest("DELETE", "/user/settings/stock_due_soon_days"),
      key("stock_due_soon_days"),
    );
    expect(res.status).toBe(204);
    expect((await get("stock_due_soon_days")).body).toEqual({ value: 5 });
  });
});
