// Owner WP: P1-12
import { describe, expect, it } from "vitest";

import { diffRows, formatRowDiff, valuesEqual } from "../compare";

describe("row comparison (harness rule 1)", () => {
  it("compares numbers numerically and everything else strictly", () => {
    expect(valuesEqual(1, 1.0)).toBe(true);
    expect(valuesEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(valuesEqual(1, 1.001)).toBe(false);
    expect(valuesEqual("1", 1)).toBe(false);
    expect(valuesEqual("", null)).toBe(false);
  });

  it("matches rows as multisets unless ordered", () => {
    const a = [{ id: 1 }, { id: 2 }, { id: 2 }];
    expect(diffRows(a, [{ id: 2 }, { id: 1 }, { id: 2 }])).toEqual({ missing: [], extra: [] });
    expect(diffRows(a, [{ id: 2 }, { id: 1 }, { id: 2 }], { ordered: true }).missing).toHaveLength(
      2,
    );
    expect(diffRows(a, [{ id: 1 }, { id: 2 }, { id: 3 }])).toEqual({
      missing: [{ id: 2 }],
      extra: [{ id: 3 }],
    });
  });

  it("treats a missing key as different from null", () => {
    expect(diffRows([{ id: 1, x: null }], [{ id: 1 }]).missing).toHaveLength(1);
  });

  it("formats a readable report", () => {
    expect(formatRowDiff("t", { missing: [], extra: [] })).toBeUndefined();
    expect(formatRowDiff("t", { missing: [{ id: 1 }], extra: [] })).toContain(
      'expected (legacy) but not found (1):\n    {"id":1}',
    );
  });
});
