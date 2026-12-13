import { describe, expect, it } from "vitest";

import {
  DATETIME_FORMAT,
  DATE_FORMAT,
  applyArrowKey,
  applyTypedShorthand,
  initialPickerValue,
  isEarlierThan,
  isValidPickerValue,
  parseStrict,
} from "./date-shortcuts";

const NOW = new Date(2026, 5, 15, 14, 30, 5); // 2026-06-15 14:30:05 local

describe("parseStrict", () => {
  it("accepts exactly the format", () => {
    expect(parseStrict("2026-02-28", DATE_FORMAT)).toEqual(new Date(2026, 1, 28));
    expect(parseStrict("2026-02-30", DATE_FORMAT)).toBeNull();
    expect(parseStrict("2026-2-28", DATE_FORMAT)).toBeNull();
    expect(parseStrict("2026-02-28 10:00:00", DATE_FORMAT)).toBeNull();
    expect(parseStrict("2026-02-28 10:00:00", DATETIME_FORMAT)).toEqual(
      new Date(2026, 1, 28, 10, 0, 0),
    );
    expect(parseStrict("2026-02-28", DATETIME_FORMAT)).toBeNull();
  });
});

describe("applyTypedShorthand", () => {
  const short = (v: string, f = DATE_FORMAT) => applyTypedShorthand(v, f, NOW);

  it("x / X → never overdue", () => {
    expect(short("x")).toEqual({ value: "2999-12-31", focusNext: true });
    expect(short("X", DATETIME_FORMAT)?.value).toBe("2999-12-31 23:59:59");
  });

  it("+/-n d/m/y relative to now", () => {
    expect(short("+1d")?.value).toBe("2026-06-16");
    expect(short("+10D")?.value).toBe("2026-06-25");
    expect(short("-1d")?.value).toBe("2026-06-14");
    expect(short("+1m")?.value).toBe("2026-07-15");
    expect(short("-2y")?.value).toBe("2024-06-15");
    expect(short("+1d", DATETIME_FORMAT)?.value).toBe("2026-06-16 14:30:05");
    expect(short("+1")).toBeNull();
    expect(short("+")).toBeNull();
    expect(short("+d")).toBeNull();
    expect(short("+1w")).toBeNull();
  });

  it("MMDD → this year, next year when already past (today included)", () => {
    expect(short("1224")?.value).toBe("2026-12-24");
    expect(short("0101")?.value).toBe("2027-01-01");
    expect(short("0615")?.value).toBe("2027-06-15");
    expect(short("0616")).toEqual({ value: "2026-06-16", focusNext: true });
    expect(short("1224", DATETIME_FORMAT)?.value).toBe("2026-12-24 00:00:00");
    expect(short("1301")).toBeNull();
    expect(short("2026")).toBeNull();
  });

  it("YYYYMMDD → YYYY-MM-DD", () => {
    expect(short("20271231")).toEqual({ value: "2027-12-31", focusNext: true });
  });

  it("YYYYMMe / YYYYMM+ → end of month", () => {
    expect(short("202702e")?.value).toBe("2027-02-28");
    expect(short("202802E")?.value).toBe("2028-02-29");
    expect(short("202704+")?.value).toBe("2027-04-30");
    expect(short("202704+", DATETIME_FORMAT)?.value).toBe("2027-04-30 23:59:59");
  });

  it("leaves ordinary text alone", () => {
    expect(short("2026-06-1")).toBeNull();
    expect(short("202")).toBeNull();
    expect(short("")).toBeNull();
  });
});

describe("applyArrowKey", () => {
  const arrow = (v: string, k: Parameters<typeof applyArrowKey>[1], shift = false) =>
    applyArrowKey(v, k, shift, DATE_FORMAT, NOW);

  it("empty → today and focus next", () => {
    expect(arrow("", "ArrowUp")).toEqual({ value: "2026-06-15", focusNext: true });
    expect(applyArrowKey("", "ArrowLeft", false, DATETIME_FORMAT, NOW)?.value).toBe(
      "2026-06-15 14:30:05",
    );
  });

  it("Up/Down = -/+ 1 day, Left/Right = -/+ 1 week", () => {
    expect(arrow("2026-03-01", "ArrowUp")).toEqual({ value: "2026-02-28", focusNext: false });
    expect(arrow("2026-03-01", "ArrowDown")?.value).toBe("2026-03-02");
    expect(arrow("2026-03-01", "ArrowLeft")?.value).toBe("2026-02-22");
    expect(arrow("2026-03-01", "ArrowRight")?.value).toBe("2026-03-08");
  });

  it("Shift: Up/Down = -/+ 1 month, Left/Right = -/+ 1 year", () => {
    expect(arrow("2026-03-31", "ArrowUp", true)?.value).toBe("2026-02-28");
    expect(arrow("2026-03-31", "ArrowDown", true)?.value).toBe("2026-04-30");
    expect(arrow("2028-02-29", "ArrowLeft", true)?.value).toBe("2027-02-28");
    expect(arrow("2026-03-31", "ArrowRight", true)?.value).toBe("2027-03-31");
  });

  it("keeps the time in datetime format; ignores invalid text", () => {
    expect(applyArrowKey("2026-03-01 08:00:00", "ArrowDown", false, DATETIME_FORMAT, NOW)?.value).toBe(
      "2026-03-02 08:00:00",
    );
    expect(arrow("2026-03-0", "ArrowDown")).toBeNull();
  });
});

describe("validation", () => {
  const base = { format: DATE_FORMAT, now: NOW } as const;
  it("required / empty / invalid", () => {
    expect(isValidPickerValue("", { ...base, required: true })).toBe(false);
    expect(isValidPickerValue("", { ...base, required: false })).toBe(true);
    expect(isValidPickerValue("2026-13-01", { ...base, required: false })).toBe(false);
    expect(isValidPickerValue("2026-06-01", { ...base, required: true })).toBe(true);
  });
  it("now limits", () => {
    expect(isValidPickerValue("2026-06-16", { ...base, limitEndToNow: true })).toBe(false);
    expect(isValidPickerValue("2026-06-15", { ...base, limitEndToNow: true })).toBe(true);
    expect(isValidPickerValue("2026-06-15", { ...base, limitStartToNow: true })).toBe(false);
    expect(isValidPickerValue("2026-06-16", { ...base, limitStartToNow: true })).toBe(true);
  });
  it("earlier than", () => {
    expect(isEarlierThan("2026-06-14", DATE_FORMAT, "2026-06-15")).toBe(true);
    expect(isEarlierThan("2026-06-15", DATE_FORMAT, "2026-06-15")).toBe(false);
    expect(isEarlierThan("abc", DATE_FORMAT, "2026-06-15")).toBe(false);
  });
});

describe("initialPickerValue", () => {
  it("initial value wins over initWithNow", () => {
    expect(initialPickerValue({ format: DATE_FORMAT, now: NOW, initWithNow: true })).toBe(
      "2026-06-15",
    );
    expect(
      initialPickerValue({
        format: DATE_FORMAT,
        now: NOW,
        initWithNow: true,
        initialValue: "2026-01-02 10:00:00",
      }),
    ).toBe("2026-01-02");
    expect(initialPickerValue({ format: DATETIME_FORMAT, now: NOW })).toBe("");
  });
});
