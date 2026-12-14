// Owner WP: P1-09
import { NextRequest } from "next/server";

import type * as ConfigModule from "@/server/config";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { createFixedClock, createTestConfig } from "@/server/contracts/testing";
import { createSystemContext } from "@/server/db/context";
import { createRepository } from "@/server/db/repository";
import { setupTestDatabase } from "@/server/db/testing";

const db = setupTestDatabase("logout");
const config = { ...createTestConfig(), mongodbUri: `mongodb://127.0.0.1:1/${db.database}` };
vi.mock("@/server/config", async (importOriginal) => ({
  ...(await importOriginal<typeof ConfigModule>()),
  getConfig: () => config,
}));

const { loginWithCredentials } = await import("@/server/auth/login");
const { hashToken } = await import("@/server/auth/sessions");
const { createUser } = await import("@/server/auth/users");
const { GET } = await import("./route");

const env = { config, clock: createFixedClock(), database: db.database };

beforeAll(async () => {
  await createUser(createSystemContext(env), "bob", null, null, "pw");
});

describe("GET /logout", () => {
  it("deletes the session tokens, expires the cookies and redirects to /", async () => {
    const login = await loginWithCredentials(
      { username: "bob", password: "pw", rememberMe: true, userAgent: "x" },
      env,
    );
    const cookie = login.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const res = await GET(new NextRequest("http://localhost/logout", { headers: { cookie } }));
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("http://localhost/");
    const setCookies = res.headers.getSetCookie();
    expect(setCookies).toHaveLength(2);
    expect(setCookies[0]).toMatch(/^grocy_session_access_token=; Expires=/);
    expect(setCookies[1]).toMatch(/^grocy_session_remember_me_token=; Expires=/);
    const repo = createRepository(createSystemContext(env));
    for (const c of login.cookies) {
      expect(await repo.count("sessions", { token_hash: hashToken(c.value) })).toBe(0);
    }
  });

  it("redirects without cookies", async () => {
    const res = await GET(new NextRequest("http://localhost/logout"));
    expect(res.status).toBe(302);
    expect(res.headers.getSetCookie()).toEqual([]);
  });

  it.each(["cross-site", "same-site"])(
    "keeps the session when another origin (%s) triggers it",
    async (site) => {
      const login = await loginWithCredentials(
        { username: "bob", password: "pw", rememberMe: false, userAgent: "x" },
        env,
      );
      const cookie = login.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
      const res = await GET(
        new NextRequest("http://localhost/logout", {
          headers: { cookie, "Sec-Fetch-Site": site },
        }),
      );
      expect(res.status).toBe(302);
      expect(res.headers.get("location")).toBe("http://localhost/");
      expect(res.headers.getSetCookie()).toEqual([]);
      const repo = createRepository(createSystemContext(env));
      for (const c of login.cookies) {
        expect(await repo.count("sessions", { token_hash: hashToken(c.value) })).toBe(1);
      }
    },
  );

  it("logs out on a same-origin or typed-in navigation", async () => {
    for (const site of ["same-origin", "none"]) {
      const login = await loginWithCredentials(
        { username: "bob", password: "pw", rememberMe: false, userAgent: "x" },
        env,
      );
      const cookie = login.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
      const res = await GET(
        new NextRequest("http://localhost/logout", {
          headers: { cookie, "Sec-Fetch-Site": site },
        }),
      );
      expect(res.headers.getSetCookie().length).toBeGreaterThan(0);
    }
  });
});
