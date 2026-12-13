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

const { GET, POST } = await import("./route");

describe("/api/users", () => {
  it("GET lists users_dto rows with order and limit", async () => {
    as();
    const all = await read(await GET(apiRequest("GET", "/users"), routeContext()));
    expect(all.status).toBe(200);
    expect((all.body as { username: string }[]).map((u) => u.username)).toEqual([
      "admin",
      "alice",
      "bob",
      "carol",
    ]);
    const paged = await read(
      await GET(apiRequest("GET", "/users?order=username:desc&limit=2"), routeContext()),
    );
    // Verified on the legacy oracle (edge).
    expect(paged.body).toEqual([
      {
        id: 4,
        username: "carol",
        first_name: null,
        last_name: "Cooper",
        row_created_timestamp: "2026-01-15 12:00:00",
        display_name: "Cooper",
        picture_file_name: null,
      },
      {
        id: 3,
        username: "bob",
        first_name: "Bob",
        last_name: null,
        row_created_timestamp: "2026-01-15 12:00:00",
        display_name: "Bob",
        picture_file_name: null,
      },
    ]);
    const bad = await read(await GET(apiRequest("GET", "/users?order=nope"), routeContext()));
    expect(bad.status).toBe(400);
  });

  it("GET needs USERS_READ", async () => {
    as(["STOCK"]);
    const res = await read(await GET(apiRequest("GET", "/users"), routeContext()));
    expect(res).toEqual({ status: 403, body: { error_message: "Permission missing: USERS_READ" } });
  });

  it("POST creates a user (password_base64 accepted)", async () => {
    as();
    const res = await POST(
      apiRequest("POST", "/users", {
        username: "dave",
        first_name: "Dave",
        last_name: null,
        password_base64: Buffer.from("pw").toString("base64"),
      }),
      routeContext(),
    );
    expect(res.status).toBe(204);
    const list = await read(await GET(apiRequest("GET", "/users"), routeContext()));
    expect(list.body).toContainEqual(
      expect.objectContaining({ username: "dave", last_name: null, display_name: "Dave" }),
    );
  });

  it("POST validates the body and reports a taken username", async () => {
    as();
    const missing = await read(
      await POST(apiRequest("POST", "/users", { username: "x" }), routeContext()),
    );
    expect(missing).toEqual({ status: 400, body: { error_message: "A password is required" } });
    const taken = await read(
      await POST(apiRequest("POST", "/users", { username: "bob", password: "x" }), routeContext()),
    );
    expect(taken.status).toBe(400);
    expect((taken.body as { error_message: string }).error_message).toMatch(
      /UNIQUE constraint failed: users.username/,
    );
  });

  it("POST needs USERS_CREATE", async () => {
    as(["USERS_READ"]);
    const res = await POST(
      apiRequest("POST", "/users", { username: "y", password: "y" }),
      routeContext(),
    );
    expect(res.status).toBe(403);
  });
});
