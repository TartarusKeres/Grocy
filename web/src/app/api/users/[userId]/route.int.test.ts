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

const { PUT, DELETE } = await import("./route");

const body = { username: "bobby", first_name: "Bobby", last_name: "", password: "" };

describe("/api/users/{userId}", () => {
  it("PUT edits another user with USERS_EDIT", async () => {
    as(["USERS_EDIT"]);
    const res = await PUT(apiRequest("PUT", "/users/3", body), routeContext({ userId: "3" }));
    expect(res.status).toBe(204);
  });

  it("PUT on yourself needs USERS_EDIT_SELF, on others USERS_EDIT", async () => {
    as(["USERS_EDIT_SELF"], { id: 3, username: "bobby" });
    expect(
      (await PUT(apiRequest("PUT", "/users/3", body), routeContext({ userId: "3" }))).status,
    ).toBe(204);
    const other = await read(
      await PUT(apiRequest("PUT", "/users/4", body), routeContext({ userId: "4" })),
    );
    expect(other).toEqual({
      status: 403,
      body: { error_message: "Permission missing: USERS_EDIT" },
    });
    as(["USERS_EDIT"], { id: 3, username: "bobby" });
    const self = await read(
      await PUT(apiRequest("PUT", "/users/3", body), routeContext({ userId: "3" })),
    );
    expect(self.status).toBe(403);
  });

  it("PUT answers 400 for a missing user or an invalid body", async () => {
    as();
    const missing = await read(
      await PUT(apiRequest("PUT", "/users/99", body), routeContext({ userId: "99" })),
    );
    expect(missing).toEqual({ status: 400, body: { error_message: "User does not exist" } });
    const invalid = await PUT(
      apiRequest("PUT", "/users/3", { username: "" }),
      routeContext({ userId: "3" }),
    );
    expect(invalid.status).toBe(400);
  });

  it("DELETE removes a user and needs USERS_EDIT", async () => {
    as(["USERS_READ"]);
    expect(
      (await DELETE(apiRequest("DELETE", "/users/4"), routeContext({ userId: "4" }))).status,
    ).toBe(403);
    as();
    expect(
      (await DELETE(apiRequest("DELETE", "/users/4"), routeContext({ userId: "4" }))).status,
    ).toBe(204);
    const again = await read(
      await DELETE(apiRequest("DELETE", "/users/4"), routeContext({ userId: "4" })),
    );
    expect(again).toEqual({ status: 400, body: { error_message: "User does not exist" } });
  });
});
