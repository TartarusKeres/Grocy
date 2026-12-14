// Owner WP: P8-04b
/**
 * Full security review (P8-04b): the user API never answers password hashes or session tokens,
 * not even to an admin (legacy `UsersService::GetUsersAsDto` drops `password`).
 */
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";

import { setupFixtureDatabase } from "../../helpers";

const fx = setupFixtureDatabase("edge");
const context = (): RequestContext => fx.context({ permissions: Object.values(PERMISSION) });

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(context()),
}));

const users = await import("@/app/api/users/route");
const user = await import("@/app/api/user/route");

const SECRET = /\$argon2|"password"|"token"/;

describe("user API secrets", () => {
  it("GET /api/users", async () => {
    const res = await users.GET(new Request("http://localhost/api/users"), {
      params: Promise.resolve({}),
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toMatch(/"username"/);
    expect(text).not.toMatch(SECRET);
  });

  it("GET /api/user", async () => {
    const res = await user.GET(new Request("http://localhost/api/user"), {
      params: Promise.resolve({}),
    });
    expect(res.status).toBe(200);
    expect(await res.text()).not.toMatch(SECRET);
  });
});
