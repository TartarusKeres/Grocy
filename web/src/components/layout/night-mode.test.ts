import { describe, expect, it } from "vitest";

import { boolVal, computeNightMode, nightModeInitScript, parseHhMm } from "./night-mode";

const at = (h: number, m = 0) => new Date(2026, 0, 15, h, m, 0);

describe("boolVal", () => {
  it.each([
    [true, true],
    ["1", true],
    ["true", true],
    [1, true],
    [false, false],
    ["0", false],
    ["", false],
    [null, false],
  ] as const)("%j → %s", (v, expected) => expect(boolVal(v)).toBe(expected));
});

describe("parseHhMm (moment strict HH:mm)", () => {
  it.each([
    ["20:00", 1200],
    ["07:05", 425],
    ["7:05", null],
    ["24:00", null],
    ["", null],
  ] as const)("%j → %s", (v, expected) => expect(parseHhMm(v)).toBe(expected));
});

describe("computeNightMode (CheckNightMode)", () => {
  it("follows the on/off/follow-system option", () => {
    expect(computeNightMode({ night_mode: "on" }, at(12), false)).toBe(true);
    expect(computeNightMode({ night_mode: "off" }, at(12), true)).toBe(false);
    expect(computeNightMode({ night_mode: "follow-system" }, at(12), true)).toBe(true);
    expect(computeNightMode({ night_mode: "follow-system" }, at(12), false)).toBe(false);
  });

  it("uses the system setting when nobody is logged in", () => {
    expect(computeNightMode({ night_mode: "on" }, at(12), false, false)).toBe(false);
  });

  it("applies the auto time range (not with follow-system)", () => {
    const base = {
      night_mode: "off",
      auto_night_mode_enabled: "1",
      auto_night_mode_time_range_from: "20:00",
      auto_night_mode_time_range_to: "23:00",
      auto_night_mode_time_range_goes_over_midnight: "0",
    };
    expect(computeNightMode(base, at(21), false)).toBe(true);
    expect(computeNightMode(base, at(19, 59), false)).toBe(false);
    expect(computeNightMode(base, at(20, 0), false)).toBe(false); // isBetween is exclusive
    expect(computeNightMode({ ...base, night_mode: "follow-system" }, at(21), false)).toBe(false);
  });

  it("legacy over-midnight quirk: only the evening part of the range is dark", () => {
    const s = {
      night_mode: "on",
      auto_night_mode_enabled: true,
      auto_night_mode_time_range_from: "20:00",
      auto_night_mode_time_range_to: "07:00",
      auto_night_mode_time_range_goes_over_midnight: true,
    };
    expect(computeNightMode(s, at(22), false)).toBe(true);
    // moment: start = today 20:00, end = tomorrow 07:00 → 03:00 today is before start
    expect(computeNightMode(s, at(3), false)).toBe(false);
  });

  it("keeps the state (null) when the time range is invalid", () => {
    expect(
      computeNightMode(
        {
          night_mode: "on",
          auto_night_mode_enabled: true,
          auto_night_mode_time_range_from: "x",
          auto_night_mode_time_range_to: "07:00",
        },
        at(22),
        false,
      ),
    ).toBeNull();
  });
});

describe("nightModeInitScript", () => {
  it("is a self-contained script that cannot break out of <script>", () => {
    const script = nightModeInitScript({ night_mode: "</script><b>" }, true);
    expect(script).not.toContain("</script>");
    expect(() => new Function(script)).not.toThrow();
  });
});
