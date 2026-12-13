// Owner WP: P5-02
import { describe, expect, it } from "vitest";

import {
  buildPermissionTree,
  disabledPermissions,
  permissionsToSave,
  togglePermission,
  type PermissionRow,
} from "./permission-tree";

// permission_hierarchy of the fixtures (id, name, parent).
const HIERARCHY: [number, string, number | null][] = [
  [1, "ADMIN", null],
  [2, "USERS", 1],
  [3, "USERS_CREATE", 2],
  [4, "USERS_EDIT", 3],
  [5, "USERS_READ", 4],
  [6, "USERS_EDIT_SELF", 1],
  [7, "STOCK", 1],
  [8, "SHOPPINGLIST", 1],
  [11, "BATTERIES", 1],
  [15, "STOCK_PURCHASE", 7],
  [16, "STOCK_CONSUME", 7],
  [26, "BATTERIES_TRACK_CHARGE_CYCLE", 11],
  [30, "MASTER_DATA_EDIT", 1],
];

function rows(granted: number[]): PermissionRow[] {
  return HIERARCHY.map(([id, name, parent]) => ({
    permission_id: id,
    permission_name: name,
    parent,
    has_permission: granted.includes(id) ? 1 : 0,
  }));
}

describe("buildPermissionTree", () => {
  it("nests by parent in id order with legacy labels", () => {
    const { roots } = buildPermissionTree(rows([]));
    expect(roots.map((n) => n.label)).toEqual(["All permissions"]);
    expect(roots[0]!.children.map((n) => n.name)).toEqual([
      "USERS",
      "USERS_EDIT_SELF",
      "STOCK",
      "SHOPPINGLIST",
      "BATTERIES",
      "MASTER_DATA_EDIT",
    ]);
    const users = roots[0]!.children[0]!;
    expect(users.children[0]!.children[0]!.children[0]!.label).toBe("Show users");
  });

  it("marks dropped features and their children", () => {
    const { roots } = buildPermissionTree(rows([]));
    const batteries = roots[0]!.children.find((n) => n.name === "BATTERIES")!;
    expect(batteries.dropped).toBe(true);
    expect(batteries.children[0]!.dropped).toBe(true);
    expect(roots[0]!.children.find((n) => n.name === "STOCK")!.dropped).toBe(false);
  });

  it("ticks granted permissions on load and disables everything below a ticked one", () => {
    const { roots, granted } = buildPermissionTree(rows([7, 15, 16]));
    expect([...granted]).toEqual([7, 15, 16]);
    expect([...disabledPermissions(roots, granted)].sort((a, b) => a - b)).toEqual([15, 16]);
  });
});

describe("togglePermission (check_hierachy)", () => {
  const { roots } = buildPermissionTree(rows([]));

  it("ticking a parent ticks all its descendants", () => {
    const next = togglePermission(roots, new Set(), 2, true);
    expect([...next].sort((a, b) => a - b)).toEqual([2, 3, 4, 5]);
    expect([...disabledPermissions(roots, next)].sort((a, b) => a - b)).toEqual([3, 4, 5]);
  });

  it("unticking a parent unticks and enables its descendants", () => {
    const next = togglePermission(roots, new Set([2, 3, 4, 5, 15]), 2, false);
    expect([...next]).toEqual([15]);
    expect(disabledPermissions(roots, next).size).toBe(0);
  });
});

describe("permissionsToSave", () => {
  const { roots } = buildPermissionTree(rows([]));

  it("sends only ticked permissions that are not disabled", () => {
    expect(permissionsToSave(roots, new Set([7, 15, 16, 30, 4]))).toEqual([4, 7, 30]);
  });

  it("sends only ADMIN when everything is ticked", () => {
    const all = togglePermission(roots, new Set(), 1, true);
    expect(permissionsToSave(roots, all)).toEqual([1]);
  });

  it("keeps hidden permissions of dropped features", () => {
    expect(permissionsToSave(roots, new Set([26, 15]))).toEqual([15, 26]);
  });
});
