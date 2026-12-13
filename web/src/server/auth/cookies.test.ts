// Owner WP: P1-09
import { describe, expect, it } from "vitest";

import { createFixedClock } from "@/server/contracts/testing";

import { parseCookieHeader, removedSessionCookie, serializeCookie, sessionCookie } from "./cookies";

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
