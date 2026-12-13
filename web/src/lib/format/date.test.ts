import { describe, expect, it } from "vitest";

import {
  humanizeDuration,
  formatPrintTimestamp,
  formatRelativeTime,
  formatTimeago,
  parseLocalDateTime,
} from "@/lib/format";

const now = new Date(2026, 11, 13, 12, 0, 0);
const at = (ms: number) => new Date(now.getTime() + ms);
const DAY = 864e5;

describe("relative time (moment fromNow)", () => {
  it.each([
    [10_000, "in a few seconds"],
    [-60_000, "a minute ago"],
    [-5 * 60_000, "5 minutes ago"],
    [50 * 60_000, "in an hour"],
    [3 * 36e5, "in 3 hours"],
    [-23 * 36e5, "a day ago"],
    [5 * DAY, "in 5 days"],
    [30 * DAY, "in a month"],
    [-100 * DAY, "3 months ago"],
    [400 * DAY, "in a year"],
    [-800 * DAY, "2 years ago"],
  ])("%d ms → %s", (diff, text) => {
    expect(formatRelativeTime(at(diff), now)).toBe(text);
  });
});

describe("formatTimeago", () => {
  it("handles the legacy markers, today and invalid values", () => {
    expect(formatTimeago("2999-12-31", now)).toEqual({ date: "Never", relative: "" });
    expect(formatTimeago("2888-12-31 00:00:00", now)).toEqual({ date: "Unknown", relative: "" });
    expect(formatTimeago("2026-12-13 08:00:00", now, { dateOnly: true })).toEqual({
      date: "2026-12-13",
      relative: "Today",
    });
    expect(formatTimeago("2026-12-18", now)).toEqual({ date: "2026-12-18", relative: "in 5 days" });
    expect(formatTimeago("bad", now)).toEqual({ date: "bad", relative: "" });
    expect(formatTimeago(null, now)).toEqual({ date: "", relative: "" });
  });

  it("parses local legacy timestamps", () => {
    expect(parseLocalDateTime("2026-12-13 12:00:00")?.getTime()).toBe(now.getTime());
    expect(formatPrintTimestamp(now)).toBe("12/13/2026 12:00 PM");
  });
});

describe("humanizeDuration", () => {
  it("matches moment duration().humanize()", () => {
    const h = 36e5;
    expect(humanizeDuration(0)).toBe("a few seconds");
    expect(humanizeDuration(1.4 * h)).toBe("an hour");
    expect(humanizeDuration(30 * h)).toBe("a day");
    expect(humanizeDuration(16 * h * 24)).toBe("16 days");
    expect(humanizeDuration(30 * h * 24)).toBe("a month");
    expect(humanizeDuration(400 * h * 24)).toBe("a year");
  });
});
