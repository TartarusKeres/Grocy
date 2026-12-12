import { afterEach, describe, expect, it } from "vitest";

import { clock, createFrozenClock, formatLocalDateTime, parseFakeNow } from "../clock";

afterEach(() => {
  delete process.env.GROCY_FAKE_NOW;
});

describe("clock", () => {
  it("uses the real time without GROCY_FAKE_NOW", () => {
    expect(clock.nowLocalString()).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(clock.today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("freezes every timestamp with GROCY_FAKE_NOW", () => {
    process.env.GROCY_FAKE_NOW = "2026-01-15 12:00:00";
    expect(clock.nowLocalString()).toBe("2026-01-15 12:00:00");
    expect(clock.today()).toBe("2026-01-15");
    expect(clock.now().getTime()).toBe(clock.now().getTime());
    process.env.GROCY_FAKE_NOW = "2027-03-04T05:06:07";
    expect(clock.nowLocalString()).toBe("2027-03-04 05:06:07");
  });

  it("returns copies so callers cannot mutate the frozen instant", () => {
    const frozen = createFrozenClock("2026-01-15 12:00:00");
    frozen.now().setFullYear(1999);
    expect(frozen.today()).toBe("2026-01-15");
  });

  it("parses ISO instants and rejects garbage", () => {
    expect(parseFakeNow("2026-01-15T12:00:00Z").toISOString()).toBe("2026-01-15T12:00:00.000Z");
    expect(formatLocalDateTime(parseFakeNow("2026-01-15"))).toBe("2026-01-15 00:00:00");
    expect(() => parseFakeNow("yesterday")).toThrow(/Invalid GROCY_FAKE_NOW/);
  });
});
