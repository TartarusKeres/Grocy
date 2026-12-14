// Owner WP: P1-09
import { beforeAll, describe, expect, it } from "vitest";

import { createFixedClock, createTestConfig } from "@/server/contracts/testing";
import type { GrocySettings, RequestContext } from "@/server/contracts";
import { getDbChangedTime, setDbChangedTime } from "@/server/db/changed-time";
import { createSystemContext } from "@/server/db/context";
import { createRepository } from "@/server/db/repository";
import { setupTestDatabase } from "@/server/db/testing";

import { createApiContextResolver } from "./api-context";
import { authenticate } from "./authenticate";
import { PEER_ADDRESS_HEADER } from "./client-address";
import { serializeCookie, type CookieChange } from "./cookies";
import { loginWithCredentials, logoutSession } from "./login";
import { LoginThrottle } from "./login-throttle";
import { hashPassword } from "./passwords";
import { hashToken, validateToken } from "./sessions";
import { seedTables } from "./testing";
import { createUser } from "./users";

const db = setupTestDatabase("auth");
const NOW = "2026-01-15 12:00:00";
const clock = createFixedClock(NOW);

function env(settings: Partial<GrocySettings> = {}) {
  return { config: createTestConfig(settings), clock, database: db.database };
}

function systemCtx(settings: Partial<GrocySettings> = {}): RequestContext {
  return createSystemContext(env(settings));
}

function cookieHeader(changes: readonly CookieChange[]): string {
  return changes.map((c) => `${c.name}=${c.value}`).join("; ");
}

function apiRequest(cookie?: string, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/system/info", {
    headers: { "User-Agent": "vitest", ...(cookie ? { Cookie: cookie } : {}), ...headers },
  });
}

/** An API resolver that records the cookies it would write. */
function resolver(settings: Partial<GrocySettings> = {}) {
  const written: CookieChange[] = [];
  const resolve = createApiContextResolver({
    ...env(settings),
    writeCookies: (changes) => {
      written.push(...changes);
      return Promise.resolve();
    },
  });
  return { resolve, written };
}

let testerId: number;

beforeAll(async () => {
  await seedTables(db.database, "edge", [
    "permission_hierarchy",
    "users",
    "user_permissions",
    "user_settings",
    "sessions",
  ]);
  const tester = await createUser(
    systemCtx({ DEFAULT_PERMISSIONS: ["STOCK"] }),
    "tester",
    "Test",
    "",
    "secret",
  );
  testerId = tester.id;
});

describe("login", () => {
  it("creates an access token (sha256 stored) and a browser-session cookie", async () => {
    const result = await loginWithCredentials(
      { username: "tester", password: "secret", rememberMe: false, userAgent: "vitest" },
      env(),
    );
    expect(result.ok).toBe(true);
    expect(result.cookies).toHaveLength(1);
    const [access] = result.cookies;
    expect(access).toMatchObject({ name: "grocy_session_access_token" });
    expect(access!.expires).toBeUndefined();
    expect(access!.value).toMatch(/^[0-9a-f]{64}$/);
    expect(serializeCookie(access!)).toBe(
      `grocy_session_access_token=${access!.value}; Path=/; HttpOnly; SameSite=Lax`,
    );
    const row = await createRepository(systemCtx()).findOne("sessions", {
      token_hash: hashToken(access!.value),
    });
    expect(row).toMatchObject({
      user_id: testerId,
      token_type: 1,
      expires: "2026-01-25 12:00:00",
      last_used: NOW,
      client_info: "vitest",
    });
  });

  it("adds a 180-day remember-me token", async () => {
    const result = await loginWithCredentials(
      { username: "tester", password: "secret", rememberMe: true, userAgent: "vitest" },
      env(),
    );
    const remember = result.cookies.find((c) => c.name === "grocy_session_remember_me_token");
    expect(remember?.expires?.getTime()).toBe(clock.now().getTime() + 15552000 * 1000);
    const row = await createRepository(systemCtx()).findOne("sessions", {
      token_hash: hashToken(remember!.value),
    });
    expect(row).toMatchObject({ token_type: 2, expires: "2026-07-14 12:00:00" });
  });

  it("rejects wrong or empty credentials", async () => {
    for (const [username, password] of [
      ["tester", "wrong"],
      ["nobody", "secret"],
      ["tester", ""],
      ["", "secret"],
    ] as const) {
      const result = await loginWithCredentials(
        { username, password, rememberMe: true, userAgent: "x" },
        env(),
      );
      expect(result).toEqual({ ok: false, cookies: [] });
    }
  });

  it("throttles failed logins and refuses even the right password meanwhile (FIX-007)", async () => {
    let now = 0;
    const throttle = new LoginThrottle({ now: () => now });
    const attempt = (password: string, clientAddress = "198.51.100.1") =>
      loginWithCredentials(
        { username: "tester", password, rememberMe: false, userAgent: "x", clientAddress },
        { ...env(), throttle },
      );
    for (let i = 0; i < 5; i++) expect((await attempt("wrong")).ok).toBe(false);
    expect(await attempt("secret")).toEqual({ ok: false, cookies: [], throttled: true });
    expect(await attempt("secret", "203.0.113.5")).toMatchObject({ throttled: true });
    now += 1000;
    expect((await attempt("secret")).ok).toBe(true);
    // Success reset the counters.
    for (let i = 0; i < 5; i++) expect((await attempt("wrong")).throttled).toBeUndefined();
  });

  it("rehashes a password hashed with other argon2id costs", async () => {
    const { hash } = await import("@node-rs/argon2");
    const weak = await hash("pw", { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    const repo = createRepository(systemCtx());
    const id = await repo.insert("users", { username: "weak", password: weak });
    const result = await loginWithCredentials(
      { username: "weak", password: "pw", rememberMe: false, userAgent: "x" },
      env(),
    );
    expect(result.ok).toBe(true);
    const row = await repo.findById("users", id);
    expect(row?.password).toMatch(/^\$argon2id\$v=19\$m=65536,t=4,p=1\$/);
  });

  it("is not available with the reverse-proxy provider", async () => {
    await expect(
      loginWithCredentials(
        { username: "tester", password: "secret", rememberMe: false, userAgent: "x" },
        env({ AUTH_CLASS: "Grocy\\Middleware\\Auth\\ReverseProxyAuthMiddleware" }),
      ),
    ).rejects.toThrow("Not implemented");
  });
});

describe("API authentication (default provider)", () => {
  async function login(rememberMe: boolean) {
    const result = await loginWithCredentials(
      { username: "tester", password: "secret", rememberMe, userAgent: "vitest" },
      env(),
    );
    return result.cookies;
  }

  it("answers 401 without a session", async () => {
    const { resolve, written } = resolver();
    await expect(resolve(apiRequest(), "default")).rejects.toMatchObject({
      status: 401,
      message: "Unauthorized",
    });
    expect(written).toEqual([]);
  });

  it("authenticates the access token: user, resolved permissions, settings", async () => {
    const cookies = await login(false);
    const { resolve, written } = resolver();
    const ctx = await resolve(apiRequest(cookieHeader(cookies)), "default");
    expect(ctx.authenticated).toBe(true);
    expect(ctx.user).toEqual({
      id: testerId,
      username: "tester",
      first_name: "Test",
      last_name: null,
      display_name: "Test",
      picture_file_name: null,
    });
    expect([...ctx.permissions].sort()).toEqual([
      "STOCK",
      "STOCK_CONSUME",
      "STOCK_EDIT",
      "STOCK_INVENTORY",
      "STOCK_OPEN",
      "STOCK_PURCHASE",
      "STOCK_TRANSFER",
    ]);
    expect(ctx.database).toBe(db.database);
    expect(ctx.locale).toBe("en");
    expect(await ctx.userSettings.get("night_mode")).toBe("follow-system");
    expect(await ctx.userSettings.get("no_such_setting")).toBeNull();
    expect(written).toEqual([]);
  });

  it("reads stored user settings", async () => {
    const repo = createRepository(systemCtx());
    await repo.insert("user_settings", { user_id: testerId, key: "night_mode", value: "on" });
    const { resolve } = resolver();
    const ctx = await resolve(apiRequest(cookieHeader(await login(false))), "default");
    expect(await ctx.userSettings.get("night_mode")).toBe("on");
  });

  it("updates last_used without changing the DB-changed time", async () => {
    const cookies = await login(false);
    await setDbChangedTime(db.database, "2026-01-01 00:00:00");
    const later = createFixedClock("2026-01-16 08:00:00");
    const ctx = { ...systemCtx(), clock: later };
    expect(await validateToken(ctx, 1, cookies[0]!.value)).toBe(true);
    const row = await createRepository(ctx).findOne("sessions", {
      token_hash: hashToken(cookies[0]!.value),
    });
    expect(row?.last_used).toBe("2026-01-16 08:00:00");
    expect(await getDbChangedTime(db.database, later)).toBe("2026-01-01 00:00:00");
  });

  it("refuses expired tokens and deletes expired sessions on the next login", async () => {
    const cookies = await login(false);
    const afterExpiry = createFixedClock("2026-01-26 12:00:00");
    const { resolve, written } = createResolverAt(afterExpiry);
    await expect(resolve(apiRequest(cookieHeader(cookies)), "default")).rejects.toMatchObject({
      status: 401,
    });
    expect(written.map((c) => [c.name, c.value])).toEqual([["grocy_session_access_token", ""]]);
    await loginWithCredentials(
      { username: "tester", password: "secret", rememberMe: false, userAgent: "x" },
      { ...env(), clock: afterExpiry },
    );
    expect(
      await createRepository(systemCtx()).count("sessions", {
        token_hash: hashToken(cookies[0]!.value),
      }),
    ).toBe(0);
  });

  it("renews the access token from a valid remember-me token", async () => {
    const cookies = await login(true);
    const remember = cookies.find((c) => c.name === "grocy_session_remember_me_token")!;
    const afterAccessExpiry = createFixedClock("2026-02-01 12:00:00");
    const { resolve, written } = createResolverAt(afterAccessExpiry);
    const ctx = await resolve(apiRequest(cookieHeader(cookies)), "default");
    expect(ctx.user?.id).toBe(testerId);
    expect(written.map((c) => c.name)).toEqual([
      "grocy_session_access_token", // removed (invalid)
      "grocy_session_access_token", // new token
      "grocy_session_remember_me_token", // lifetime extended
    ]);
    expect(written[0]!.value).toBe("");
    const renewed = written[1]!.value;
    expect(renewed).toMatch(/^[0-9a-f]{64}$/);
    expect(written[2]).toMatchObject({ value: remember.value });
    // The renewed access token works on its own.
    const again = createResolverAt(afterAccessExpiry);
    const ctx2 = await again.resolve(
      apiRequest(`grocy_session_access_token=${renewed}`),
      "default",
    );
    expect(ctx2.user?.id).toBe(testerId);
  });

  it("removes both cookies when neither token is valid", async () => {
    const { resolve, written } = resolver();
    await expect(
      resolve(
        apiRequest("grocy_session_access_token=bad; grocy_session_remember_me_token=bad"),
        "ical",
      ),
    ).rejects.toMatchObject({ status: 401 });
    expect(written.map((c) => [c.name, c.value])).toEqual([
      ["grocy_session_access_token", ""],
      ["grocy_session_remember_me_token", ""],
    ]);
  });

  it("lets public routes through without a user", async () => {
    const { resolve } = resolver();
    const ctx = await resolve(apiRequest(), "public");
    expect(ctx).toMatchObject({ authenticated: false, user: null });
    expect(ctx.permissions.size).toBe(0);
  });

  function createResolverAt(at: ReturnType<typeof createFixedClock>) {
    const written: CookieChange[] = [];
    const resolve = createApiContextResolver({
      ...env(),
      clock: at,
      writeCookies: (changes) => {
        written.push(...changes);
        return Promise.resolve();
      },
    });
    return { resolve, written };
  }
});

describe("logout", () => {
  it("deletes both tokens and expires both cookies", async () => {
    const result = await loginWithCredentials(
      { username: "tester", password: "secret", rememberMe: true, userAgent: "x" },
      env(),
    );
    const jar = new Map(result.cookies.map((c) => [c.name, c.value]));
    const changes = await logoutSession(jar, env());
    expect(changes.map((c) => [c.name, c.value])).toEqual([
      ["grocy_session_access_token", ""],
      ["grocy_session_remember_me_token", ""],
    ]);
    const repo = createRepository(systemCtx());
    for (const c of result.cookies) {
      expect(await repo.count("sessions", { token_hash: hashToken(c.value) })).toBe(0);
    }
    const { resolve } = resolver();
    await expect(
      resolve(apiRequest(cookieHeader(result.cookies)), "default"),
    ).rejects.toMatchObject({
      status: 401,
    });
  });
});

describe("auth-bypass modes", () => {
  it.each([
    ["DISABLE_AUTH", { DISABLE_AUTH: true }],
    ["dev mode", { MODE: "dev" }],
  ] as const)("%s uses the first user without credentials", async (_name, settings) => {
    const { resolve } = resolver(settings);
    const ctx = await resolve(apiRequest(), "default");
    expect(ctx.authenticated).toBe(true);
    expect(ctx.user).toMatchObject({ id: 1, username: "admin" });
    expect(ctx.permissions.has("ADMIN")).toBe(true);
    expect(ctx.permissions.has("USERS_READ")).toBe(true);
  });

  it("embedded installs use the first user too", async () => {
    const config = { ...createTestConfig(), isEmbeddedInstall: true };
    const { ctx } = await authenticate({
      request: {
        url: new URL("http://localhost/stock"),
        headers: new Headers(),
        cookies: new Map(),
        routeKind: "page",
      },
      canSetCookies: false,
      config,
      clock,
      database: db.database,
    });
    expect(ctx.user?.id).toBe(1);
  });
});

describe("reverse-proxy provider", () => {
  const RP = { AUTH_CLASS: "reverse-proxy", REVERSE_PROXY_AUTH_HEADER: "X-Remote-User" } as const;

  it("authenticates the header's user", async () => {
    const { resolve } = resolver(RP);
    const ctx = await resolve(apiRequest(undefined, { "X-Remote-User": "tester" }), "default");
    expect(ctx.user?.id).toBe(testerId);
  });

  it("creates unknown users with DEFAULT_PERMISSIONS", async () => {
    const { resolve } = resolver({ ...RP, DEFAULT_PERMISSIONS: ["SHOPPINGLIST"] });
    const ctx = await resolve(apiRequest(undefined, { "X-Remote-User": "newbie" }), "default");
    expect(ctx.user).toMatchObject({ username: "newbie", display_name: "newbie" });
    expect([...ctx.permissions].sort()).toEqual([
      "SHOPPINGLIST",
      "SHOPPINGLIST_ITEMS_ADD",
      "SHOPPINGLIST_ITEMS_DELETE",
    ]);
    const row = await createRepository(systemCtx()).findOne("users", { username: "newbie" });
    expect(row?.password).toMatch(/^\$argon2id\$/);
  });

  it("fails with the legacy message when the header is missing", async () => {
    const { resolve } = resolver(RP);
    await expect(resolve(apiRequest(), "default")).rejects.toThrow(
      "ReverseProxyAuthMiddleware: X-Remote-User header is missing or invalid",
    );
  });

  it("accepts the header only from REVERSE_PROXY_AUTH_TRUSTED_PROXIES when set (FIX-007)", async () => {
    const { resolve } = resolver({ ...RP, REVERSE_PROXY_AUTH_TRUSTED_PROXIES: ["10.0.0.0/8"] });
    const request = (peer?: string) =>
      apiRequest(undefined, {
        "X-Remote-User": "tester",
        ...(peer === undefined ? {} : { [PEER_ADDRESS_HEADER]: peer }),
      });
    expect((await resolve(request("::ffff:10.0.0.7"), "default")).user?.id).toBe(testerId);
    await expect(resolve(request("192.168.1.20"), "default")).rejects.toThrow("Unauthorized");
    await expect(resolve(request(), "default")).rejects.toThrow("Unauthorized");
  });

  it("reads the environment variable with REVERSE_PROXY_AUTH_USE_ENV", async () => {
    const name = "GROCY_TEST_REMOTE_USER";
    const settings = { ...RP, REVERSE_PROXY_AUTH_HEADER: name, REVERSE_PROXY_AUTH_USE_ENV: true };
    const { resolve } = resolver(settings);
    delete process.env[name];
    await expect(resolve(apiRequest(), "default")).rejects.toThrow(
      `ReverseProxyAuthMiddleware: ${name} env variable is missing (could not be found in $_SERVER array)`,
    );
    process.env[name] = "";
    await expect(resolve(apiRequest(), "default")).rejects.toThrow(
      `ReverseProxyAuthMiddleware: ${name} env variable is invalid`,
    );
    process.env[name] = "tester";
    try {
      expect((await resolve(apiRequest(), "default")).user?.id).toBe(testerId);
    } finally {
      delete process.env[name];
    }
  });
});

describe("passwords", () => {
  it("hash with PHP's argon2id defaults", async () => {
    expect(await hashPassword("x")).toMatch(/^\$argon2id\$v=19\$m=65536,t=4,p=1\$/);
  });
});
