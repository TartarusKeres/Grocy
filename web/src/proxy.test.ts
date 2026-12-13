// Owner WP: P1-09
import { NextRequest } from "next/server";

import type * as ConfigModule from "@/server/config";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestConfig } from "@/server/contracts/testing";
import type { GrocySettings } from "@/server/contracts";

const settings: { current: Partial<GrocySettings> } = { current: {} };
vi.mock("@/server/config", async (importOriginal) => ({
  ...(await importOriginal<typeof ConfigModule>()),
  getConfig: () => createTestConfig(settings.current),
}));

const { proxy, config } = await import("./proxy");

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost${path}`, cookie ? { headers: { cookie } } : {});

describe("proxy", () => {
  beforeEach(() => {
    settings.current = {};
  });

  it("redirects pages without a session cookie to /login", () => {
    const res = proxy(request("/stock?x=1"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/login");
  });

  it("lets pages with either session cookie through (validated later)", () => {
    expect(
      proxy(request("/stock", "grocy_session_access_token=x")).headers.get("location"),
    ).toBeNull();
    expect(
      proxy(request("/stock", "grocy_session_remember_me_token=x")).headers.get("location"),
    ).toBeNull();
  });

  it("keeps / and /login public", () => {
    expect(proxy(request("/")).headers.get("location")).toBeNull();
    expect(proxy(request("/login")).headers.get("location")).toBeNull();
  });

  it("does nothing in auth-bypass modes and with the reverse-proxy provider", () => {
    settings.current = { DISABLE_AUTH: true };
    expect(proxy(request("/stock")).headers.get("location")).toBeNull();
    settings.current = { AUTH_CLASS: "reverse-proxy" };
    expect(proxy(request("/stock")).headers.get("location")).toBeNull();
  });

  it("does not match the API, Next.js internals or static files", () => {
    const re = new RegExp(`^${config.matcher[0]}$`);
    expect(re.test("/stock")).toBe(true);
    expect(re.test("/productform/new")).toBe(true);
    expect(re.test("/api/system/info")).toBe(false);
    expect(re.test("/_next/static/chunk.js")).toBe(false);
    expect(re.test("/img/icon-32.png")).toBe(false);
  });
});
