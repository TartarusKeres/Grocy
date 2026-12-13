// Owner WP: P5-15
import { describe, expect, it } from "vitest";

import { bySortNumber } from "./sections";
import { addDays, dayHeader, mealPlanHref, rangeTitle, visibleDays, weekStart } from "./week";

describe("week helpers", () => {
  it("starts the week on the configured first day", () => {
    // 2026-01-15 is a Thursday.
    expect(weekStart("2026-01-15", 0)).toBe("2026-01-11");
    expect(weekStart("2026-01-15", 1)).toBe("2026-01-12");
    expect(weekStart("2026-01-15", 4)).toBe("2026-01-15");
    expect(weekStart("2026-01-15", 5)).toBe("2026-01-09");
  });

  it("shows seven days, or one in the day view", () => {
    expect(visibleDays("2026-01-15", 0, false)).toEqual([
      "2026-01-11",
      "2026-01-12",
      "2026-01-13",
      "2026-01-14",
      "2026-01-15",
      "2026-01-16",
      "2026-01-17",
    ]);
    expect(visibleDays("2026-01-15", 0, true)).toEqual(["2026-01-15"]);
  });

  it("adds days across months and years", () => {
    expect(addDays("2025-12-30", 3)).toBe("2026-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("formats headers, titles and links", () => {
    expect(dayHeader("2026-01-15")).toBe("Thu 1/15");
    expect(rangeTitle(visibleDays("2026-01-15", 0, false))).toBe("Jan 11 – 17, 2026");
    expect(rangeTitle(visibleDays("2026-01-29", 0, false))).toBe("Jan 25 – 31, 2026");
    expect(rangeTitle(visibleDays("2026-02-01", 1, false))).toBe("Jan 26 – Feb 1, 2026");
    expect(rangeTitle(visibleDays("2026-01-01", 1, false))).toBe("Dec 29, 2025 – Jan 4, 2026");
    expect(rangeTitle(["2026-01-15"])).toBe("Thu, Jan 15, 2026");
    expect(mealPlanHref("2026-01-11", false)).toBe("/mealplan?start=2026-01-11");
    expect(mealPlanHref("2026-01-11", true)).toBe("/mealplan?start=2026-01-11&days=0");
  });
});

describe("bySortNumber", () => {
  it("orders like SQLite: NULL first, then by number, ties by id", () => {
    const rows = [
      { id: 3, sort_number: 2 },
      { id: 1, sort_number: null },
      { id: 2, sort_number: 2 },
      { id: -1, sort_number: -1 },
    ];
    expect([...rows].sort(bySortNumber).map((r) => r.id)).toEqual([1, -1, 2, 3]);
  });
});
