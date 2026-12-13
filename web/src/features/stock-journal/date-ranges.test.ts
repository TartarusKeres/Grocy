// Owner WP: P5-11
import { describe, expect, it } from "vitest";

import { dateRangePresets, monthRange } from "./date-ranges";

describe("spendings date range presets", () => {
  it("computes the legacy ranges from today", () => {
    const presets = Object.fromEntries(
      dateRangePresets("2026-03-01").map((p) => [p.label, `${p.start} - ${p.end}`]),
    );
    expect(presets).toEqual({
      Today: "2026-03-01 - 2026-03-01",
      Yesterday: "2026-02-28 - 2026-02-28",
      "Last 7 days": "2026-02-23 - 2026-03-01",
      "Last 14 days": "2026-02-16 - 2026-03-01",
      "Last 30 days": "2026-01-31 - 2026-03-01",
      "This month": "2026-03-01 - 2026-03-31",
      "Last month": "2026-02-01 - 2026-02-28",
      "This year": "2026-01-01 - 2026-12-31",
      "Last year": "2025-01-01 - 2025-12-31",
    });
  });

  it("month ranges cross year boundaries", () => {
    expect(monthRange("2026-01-15", -1)).toEqual({ start: "2025-12-01", end: "2025-12-31" });
    expect(monthRange("2024-02-10")).toEqual({ start: "2024-02-01", end: "2024-02-29" });
  });
});
