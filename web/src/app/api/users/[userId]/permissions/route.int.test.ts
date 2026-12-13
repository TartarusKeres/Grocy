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

const { GET, POST, PUT } = await import("./route");

const params = routeContext({ userId: "3" });

describe("/api/users/{userId}/permissions", () => {
  it("GET lists the user's permission rows", async () => {
    as();
    const res = await read(await GET(apiRequest("GET", "/users/3/permissions"), params));
    expect(res).toEqual({
      status: 200,
      body: [
        { id: 5, permission_id: 7, user_id: 3 },
        { id: 6, permission_id: 24, user_id: 3 },
        { id: 7, permission_id: 29, user_id: 3 },
      ],
    });
  });

  it("POST adds one; a duplicate fails like legacy", async () => {
    as();
    expect(
      (await POST(apiRequest("POST", "/users/3/permissions", { permission_id: 2 }), params)).status,
    ).toBe(204);
    const dup = await read(
      await POST(apiRequest("POST", "/users/3/permissions", { permission_id: 2 }), params),
    );
    // Verified on the legacy oracle.
    expect(dup).toEqual({
      status: 400,
      body: {
        error_message:
          "SQLSTATE[23000]: Integrity constraint violation: 19 UNIQUE constraint failed: user_permissions.user_id, user_permissions.permission_id",
      },
    });
  });

  it("PUT replaces them and validates the body", async () => {
    as();
    expect(
      (await PUT(apiRequest("PUT", "/users/3/permissions", { permissions: [4, 5] }), params))
        .status,
    ).toBe(204);
    const list = await read(await GET(apiRequest("GET", "/users/3/permissions"), params));
    expect((list.body as { permission_id: number }[]).map((p) => p.permission_id)).toEqual([4, 5]);
    const bad = await PUT(apiRequest("PUT", "/users/3/permissions", { permissions: "x" }), params);
    expect(bad.status).toBe(400);
  });

  it("every method needs ADMIN", async () => {
    as(["USERS"]);
    expect((await GET(apiRequest("GET", "/users/3/permissions"), params)).status).toBe(403);
    expect(
      (await POST(apiRequest("POST", "/users/3/permissions", { permission_id: 2 }), params)).status,
    ).toBe(403);
    expect(
      (await PUT(apiRequest("PUT", "/users/3/permissions", { permissions: [] }), params)).status,
    ).toBe(403);
  });
});
