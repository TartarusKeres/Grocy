// Owner WP: P2-06
import { describe, expect, it } from "vitest";

import { subtractMonths } from "./service";

describe("subtractMonths (SQLite DATE(d, '-N months'))", () => {
  it.each([
    ["2026-01-15", 6, "2025-07-15"],
    ["2026-03-31", 1, "2026-03-03"],
    ["2024-05-31", 3, "2024-03-02"],
    ["2026-12-13", 12, "2025-12-13"],
    ["2026-01-15", 9999, "1192-10-15"],
  ])("%s - %i months = %s", (date, months, expected) => {
    expect(subtractMonths(date, months)).toBe(expected);
  });
});
