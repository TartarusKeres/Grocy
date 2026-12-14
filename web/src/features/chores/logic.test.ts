// Owner WP: P5-16
import { describe, expect, it } from "vitest";

import {
  choreDueType,
  matchesStatus,
  normalisePeriod,
  overviewTrackedTime,
  periodInputs,
  periodTypeLabel,
  scheduleInfo,
  weekdaysConfig,
  weekdaysOf,
} from "./logic";

describe("chores logic", () => {
  it("labels and schedule texts", () => {
    expect(periodTypeLabel("weekly")).toBe("Weekly");
    expect(periodTypeLabel("odd")).toBe("odd");
    expect(scheduleInfo("hourly", 1)).toBe(
      "This means the next execution of this chore is scheduled 1 hour after the last execution",
    );
    expect(scheduleInfo("hourly", 72)).toBe(
      "This means the next execution of this chore is scheduled 72 hours after the last execution",
    );
    expect(scheduleInfo("manually", 3)).toBe(
      "This means the next execution of this chore is not scheduled",
    );
    expect(periodInputs("monthly")).toEqual({ days: true, weekdays: false, interval: true });
    expect(periodInputs("adaptive")).toEqual({ days: false, weekdays: false, interval: false });
  });

  it("weekday config keeps Monday…Sunday order", () => {
    expect(weekdaysOf("thursday,monday,bogus")).toEqual(["thursday", "monday"]);
    expect(weekdaysConfig(["sunday", "monday"])).toBe("monday,sunday");
  });

  it("normalises period values like choreform.js", () => {
    const base = { period_days: 15, period_interval: 3, weekdays: ["monday"] };
    expect(normalisePeriod({ ...base, period_type: "monthly" })).toEqual({
      period_days: 15,
      period_interval: 3,
      period_config: "",
    });
    expect(normalisePeriod({ ...base, period_type: "weekly" })).toEqual({
      period_days: 1,
      period_interval: 3,
      period_config: "monday",
    });
    expect(normalisePeriod({ ...base, period_type: "adaptive" })).toMatchObject({
      period_days: 1,
      period_interval: 1,
    });
  });

  it("due types and the status filter", () => {
    const now = "2026-01-15 12:00:00";
    const limit = "2026-01-20 12:00:00";
    expect(choreDueType(null, now, 5, limit)).toBeNull();
    expect(choreDueType("2026-01-15 11:59:59", now, 5, limit)).toBe("overdue");
    expect(choreDueType("2026-01-15 23:59:59", now, 5, limit)).toBe("duetoday");
    expect(choreDueType("2026-01-20 12:00:00", now, 5, limit)).toBe("duesoon");
    expect(choreDueType("2026-01-20 12:00:00", now, 0, limit)).toBeNull();
    expect(matchesStatus("duetoday", "duesoon")).toBe(true);
    expect(matchesStatus("overdue", "duesoon")).toBe(false);
    expect(matchesStatus(null, "")).toBe(true);
  });

  it("overview tracked time", () => {
    const base = { now: "2026-01-15 12:00:00", next: "2026-01-16 08:00:00", dateOnly: false };
    expect(overviewTrackedTime({ ...base, skipped: false, trackNow: false })).toBe(base.next);
    expect(overviewTrackedTime({ ...base, skipped: false, trackNow: true })).toBe(base.now);
    expect(overviewTrackedTime({ ...base, skipped: true, trackNow: true })).toBe(base.next);
    expect(
      overviewTrackedTime({ ...base, next: null, skipped: false, trackNow: false, dateOnly: true }),
    ).toBe("2026-01-15");
  });
});
