import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../../tests/helpers";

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

const { GET } = await import("./route");

describe("/api/user/settings", () => {
  it("GET merges stored values into the defaults", async () => {
    as(["STOCK"]);
    const res = await read(await GET(apiRequest("GET", "/user/settings"), routeContext()));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      night_mode: "follow-system",
      auto_night_mode_enabled: false,
      stock_due_soon_days: "7",
      shopping_list_show_calendar: "1",
    });
  });
});
