// Owner WP: P1-09
import { describe, expect, it } from "vitest";

import { createFixedClock } from "@/server/contracts/testing";

import {
  isSecureRequest,
  nextCookieOptions,
  parseCookieHeader,
  removedSessionCookie,
  serializeCookie,
  sessionCookie,
} from "./cookies";

const clock = createFixedClock("2026-01-15 12:00:00");

describe("session cookies", () => {
  it("serialises like BaseAuthMiddleware::SetSessionCookie", () => {
    expect(serializeCookie(sessionCookie(1, "abc", clock))).toBe(
      "grocy_session_access_token=abc; Path=/; HttpOnly; SameSite=Lax",
    );
    const remember = sessionCookie(2, "def", clock);
    expect(remember.expires!.getTime() - clock.now().getTime()).toBe(15552000 * 1000);
    expect(serializeCookie(remember)).toMatch(
      /^grocy_session_remember_me_token=def; Expires=.+ GMT; Path=\/; HttpOnly; SameSite=Lax$/,
    );
    const removed = removedSessionCookie(1, clock);
    expect(removed.value).toBe("");
    expect(removed.expires!.getTime()).toBe(clock.now().getTime() - 3600 * 1000);
  });

  it("adds Secure over HTTPS (FIX-007)", () => {
    const change = sessionCookie(1, "abc", clock);
    expect(serializeCookie(change, true)).toBe(
      "grocy_session_access_token=abc; Path=/; HttpOnly; SameSite=Lax; Secure",
    );
    expect(nextCookieOptions(change, true)).toMatchObject({ secure: true, httpOnly: true });
    expect(nextCookieOptions(change)).not.toHaveProperty("secure");
  });

  it("detects HTTPS from the URL or X-Forwarded-Proto", () => {
    const h = (proto?: string) => new Headers(proto ? { "x-forwarded-proto": proto } : {});
    expect(isSecureRequest(h("https"))).toBe(true);
    expect(isSecureRequest(h("HTTPS, http"))).toBe(true);
    expect(isSecureRequest(h("http"))).toBe(false);
    expect(isSecureRequest(h())).toBe(false);
    expect(isSecureRequest(h("http"), new URL("https://grocy.example/"))).toBe(true);
    expect(isSecureRequest(h(), new URL("http://grocy.example/"))).toBe(false);
  });

  it("parses Cookie headers (first value wins, URL-decoded)", () => {
    const jar = parseCookieHeader("a=1; b=x%20y; a=2; broken; c=%E0");
    expect([...jar]).toEqual([
      ["a", "1"],
      ["b", "x y"],
      ["c", "%E0"],
    ]);
    expect(parseCookieHeader(null).size).toBe(0);
  });
});
