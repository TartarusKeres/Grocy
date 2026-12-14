// Owner WP: FIX-007
import { describe, expect, it } from "vitest";

import {
  ADDRESS_POLICY,
  LoginThrottle,
  USERNAME_POLICY,
  loginThrottleKeys,
  type ThrottleKey,
} from "./login-throttle";

function setup(maxEntries?: number) {
  let now = 1_000_000;
  const throttle = new LoginThrottle({ now: () => now, maxEntries });
  return {
    throttle,
    advance(ms: number) {
      now += ms;
    },
  };
}

const user = (name: string): ThrottleKey => ({ key: `user:${name}`, policy: USERNAME_POLICY });

describe("LoginThrottle", () => {
  it("allows the free failures, then delays exponentially up to the cap", () => {
    const { throttle, advance } = setup();
    const keys = [user("admin")];
    for (let i = 0; i < 5; i++) expect(throttle.begin(keys)).toBe(0);
    expect(throttle.begin(keys)).toBe(1000);
    advance(1000);
    expect(throttle.begin(keys)).toBe(0); // 6th failure
    expect(throttle.begin(keys)).toBe(2000);
    advance(2000);
    expect(throttle.begin(keys)).toBe(0); // 7th
    expect(throttle.retryAfterMs(keys[0]!)).toBe(4000);
    for (let i = 0; i < 20; i++) {
      advance(throttle.retryAfterMs(keys[0]!));
      expect(throttle.begin(keys)).toBe(0);
    }
    expect(throttle.retryAfterMs(keys[0]!)).toBe(USERNAME_POLICY.maxDelayMs);
  });

  it("does not count refused attempts", () => {
    const { throttle, advance } = setup();
    const keys = [user("a")];
    for (let i = 0; i < 5; i++) throttle.begin(keys);
    for (let i = 0; i < 10; i++) expect(throttle.begin(keys)).toBeGreaterThan(0);
    advance(1000);
    expect(throttle.begin(keys)).toBe(0);
    expect(throttle.retryAfterMs(keys[0]!)).toBe(2000);
  });

  it("resets every key on success", () => {
    const { throttle } = setup();
    const keys = loginThrottleKeys("Admin", "10.0.0.1");
    for (let i = 0; i < 5; i++) throttle.begin(keys);
    expect(throttle.begin(keys)).toBeGreaterThan(0);
    throttle.succeed(keys);
    expect(throttle.begin(keys)).toBe(0);
  });

  it("throttles when any key is throttled, and counts per key", () => {
    const { throttle } = setup();
    const address = (name: string, ip: string) => loginThrottleKeys(name, ip);
    // Username key: case-insensitive, independent of the address.
    for (let i = 0; i < 5; i++) throttle.begin(address("admin", `10.0.0.${i}`));
    expect(throttle.begin(address(" ADMIN ", "10.0.0.99"))).toBeGreaterThan(0);
    expect(throttle.begin(address("other", "10.0.0.99"))).toBe(0);
    // Address key: many usernames from one address.
    for (let i = 0; i < ADDRESS_POLICY.freeFailures; i++) {
      expect(throttle.begin(address(`user${i}`, "192.168.1.5"))).toBe(0);
    }
    expect(throttle.begin(address("fresh", "192.168.1.5"))).toBeGreaterThan(0);
  });

  it("forgets keys after a day without failures", () => {
    const { throttle, advance } = setup();
    const keys = [user("a")];
    for (let i = 0; i < 8; i++) {
      advance(throttle.retryAfterMs(keys[0]!));
      throttle.begin(keys);
    }
    advance(USERNAME_POLICY.forgetAfterMs + 1);
    for (let i = 0; i < 5; i++) expect(throttle.begin(keys)).toBe(0);
  });

  it("keeps at most maxEntries keys, dropping the oldest", () => {
    const { throttle } = setup(2);
    for (let i = 0; i < 5; i++) throttle.begin([user("old")]);
    throttle.begin([user("b")]);
    throttle.begin([user("c")]);
    expect(throttle.retryAfterMs(user("old"))).toBe(0);
  });

  it("uses an 'unknown' address key when the address is not known", () => {
    expect(loginThrottleKeys("x", null).map((k) => k.key)).toEqual(["user:x", "ip:unknown"]);
  });
});
