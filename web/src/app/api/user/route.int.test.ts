import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { apiRequest, read, routeContext } from "@/server/services/users/testing";

import { setupFixtureDatabase } from "../../../../tests/helpers";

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

describe("/api/user", () => {
  it("GET returns an array with the current user's users_dto row (legacy shape)", async () => {
    as(["STOCK"], { id: 2, username: "alice" });
    const res = await read(await GET(apiRequest("GET", "/user"), routeContext()));
    expect(res).toEqual({
      status: 200,
      body: [
        {
          id: 2,
          username: "alice",
          first_name: "Alice",
          last_name: "Anderson",
          row_created_timestamp: "2026-01-15 12:00:00",
          display_name: "Alice Anderson",
          picture_file_name: null,
        },
      ],
    });
  });
});
