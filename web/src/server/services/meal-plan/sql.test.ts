// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { castText, mealPlanShadowName, mealPlanWeekName, strftimeYearWeek } from "./sql";

describe("meal plan SQL helpers", () => {
  // Expected values from the oracle (SQLite 3.54): STRFTIME('%Y-%W', d), LTRIM(…, '0').
  it.each([
    ["2026-01-01", "2026-00", "2026-00"],
    ["2026-01-04", "2026-00", "2026-00"],
    ["2026-01-05", "2026-01", "2026-01"],
    ["2027-01-01", "2027-00", "2027-00"],
    ["2024-12-30", "2024-53", "2024-53"],
    ["2026-02-30", "2026-09", "2026-09"],
    ["2026-01-15 10:00", "2026-02", "2026-02"],
    ["2026-01-15T03:00:00Z", "2026-02", "2026-02"],
    ["2026-01-15 ", "2026-02", "2026-02"],
    [2461055.5, "2026-02", "2026-02"],
    ["0999-05-05", "0999-17", "999-17"],
    [" 2026-01-15", null, null],
    ["2026-1-5", null, null],
    ["x", null, null],
    [null, null, null],
  ] as const)("%s", (day, week, name) => {
    expect(strftimeYearWeek(day)).toBe(week);
    expect(mealPlanWeekName(day)).toBe(name);
  });

  it("builds shadow names like CAST(day AS TEXT) || '#' || CAST(id AS TEXT)", () => {
    expect(mealPlanShadowName("2026-01-15", 3)).toBe("2026-01-15#3");
    expect(mealPlanShadowName(null, 3)).toBeNull();
    expect(castText(5)).toBe("5");
    expect(castText(1.5)).toBe("1.5");
  });
});
