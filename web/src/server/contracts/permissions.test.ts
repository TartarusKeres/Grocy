import { describe, expect, it } from "vitest";

import { isPermissionName, PERMISSION, PERMISSION_HIERARCHY } from "./permissions";

describe("permissions", () => {
  it("has the 30 legacy permissions, each constant equal to its name", () => {
    expect(Object.keys(PERMISSION)).toHaveLength(30);
    for (const [key, value] of Object.entries(PERMISSION)) {
      expect(value).toBe(key);
    }
  });

  it("hierarchy covers every permission once with ids 1..30", () => {
    expect(PERMISSION_HIERARCHY.map((p) => p.id)).toEqual(
      Array.from({ length: 30 }, (_, i) => i + 1),
    );
    expect(new Set(PERMISSION_HIERARCHY.map((p) => p.name))).toEqual(
      new Set(Object.values(PERMISSION)),
    );
  });

  it("is a tree rooted at ADMIN", () => {
    const ids = new Set(PERMISSION_HIERARCHY.map((p) => p.id));
    const roots = PERMISSION_HIERARCHY.filter((p) => p.parent === null);
    expect(roots.map((p) => p.name)).toEqual(["ADMIN"]);
    for (const entry of PERMISSION_HIERARCHY) {
      if (entry.parent !== null) {
        expect(ids.has(entry.parent)).toBe(true);
        expect(entry.parent).toBeLessThan(entry.id);
      }
    }
  });

  it("validates names", () => {
    expect(isPermissionName("STOCK_EDIT")).toBe(true);
    expect(isPermissionName("stock_edit")).toBe(false);
  });
});
