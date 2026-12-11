import { describe, expect, it, vi } from "vitest";

import {
  createFixedClock,
  createTestConfig,
  createTestRequestContext,
  TEST_NOW,
  TEST_USER,
} from "./testing";

describe("contract test doubles", () => {
  it("fixed clock returns legacy local strings", () => {
    const clock = createFixedClock("2026-03-04 05:06:07");
    expect(clock.nowLocalString()).toBe("2026-03-04 05:06:07");
    expect(clock.today()).toBe("2026-03-04");
    expect(clock.now()).not.toBe(clock.now());
    expect(createFixedClock().nowLocalString()).toBe(TEST_NOW);
    expect(() => createFixedClock("2026-03-04")).toThrow();
  });

  it("feature flags follow PHP truthiness of raw override values", () => {
    expect(createTestConfig().isFeatureEnabled("STOCK")).toBe(true);
    expect(createTestConfig().isFeatureEnabled("LABEL_PRINTER")).toBe(false);
    expect(createTestConfig({ FEATURE_FLAG_STOCK: "0" }).isFeatureEnabled("STOCK")).toBe(false);
    expect(createTestConfig({ FEATURE_FLAG_STOCK: "" }).isFeatureEnabled("STOCK")).toBe(false);
    expect(
      createTestConfig({ FEATURE_FLAG_LABEL_PRINTER: "1" }).isFeatureEnabled("LABEL_PRINTER"),
    ).toBe(true);
  });

  it("builds a request context with defaults and overrides", async () => {
    const ctx = createTestRequestContext({ userSettings: { stock_due_soon_days: "7" } });
    expect(ctx.user).toEqual(TEST_USER);
    expect(ctx.authenticated).toBe(true);
    expect(ctx.permissions.has("ADMIN")).toBe(true);
    expect(ctx.mode).toBe("production");
    expect(await ctx.userSettings.get("stock_due_soon_days")).toBe("7");
    expect(await ctx.userSettings.get("unknown")).toBeNull();

    const fn = vi.fn();
    ctx.afterCommit(fn);
    expect(fn).toHaveBeenCalledOnce();

    const anonymous = createTestRequestContext({ user: null, permissions: [] });
    expect(anonymous.authenticated).toBe(false);
    expect(anonymous.permissions.size).toBe(0);
  });
});
