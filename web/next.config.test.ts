import { describe, expect, it } from "vitest";

import { normalizeBasePath } from "./next.config";

describe("normalizeBasePath (GROCY_BASE_PATH)", () => {
  it.each([
    [undefined, ""],
    ["", ""],
    ["/", ""],
    ["  ", ""],
    ["/grocy", "/grocy"],
    ["/grocy/", "/grocy"],
    ["/apps/grocy//", "/apps/grocy"],
  ])("normalizes %j to %j", (raw, expected) => {
    expect(normalizeBasePath(raw)).toBe(expected);
  });

  it.each(["grocy", "http://example.com/grocy", "/gro cy", "/grocy?x=1"])("rejects %j", (raw) => {
    expect(() => normalizeBasePath(raw)).toThrow(/GROCY_BASE_PATH/);
  });
});
