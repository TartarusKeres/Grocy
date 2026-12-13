// Owner WP: P1-09
import { describe, expect, it } from "vitest";

import { setupTestDatabase } from "@/server/db/testing";

import { readSnapshot, seedTables, type FixtureName } from "../auth/testing";

import { permission_tree } from "./permission_tree";
import { uihelper_user_permissions } from "./uihelper_user_permissions";
import { user_permissions_resolved } from "./user_permissions_resolved";

/**
 * Snapshot parity of the three permission views (P1-12's `expectReadModelParity` did not exist
 * yet): same columns in legacy order and the same rows in the same order.
 */
const db = setupTestDatabase("perm-views");
const models = [permission_tree, user_permissions_resolved, uihelper_user_permissions];
const fixtures: FixtureName[] = ["edge", "demo", "empty"];

describe.each(fixtures)("permission views parity (%s)", (fixture) => {
  it.each(models.map((m) => [m.name, m] as const))("%s", async (_name, model) => {
    await seedTables(db.database, fixture, ["permission_hierarchy", "users", "user_permissions"]);
    const snapshot = readSnapshot(fixture, "views", model.name);
    expect(model.columns).toEqual(snapshot.columns);
    const rows = await model.query(db.context());
    expect(rows.map((r) => Object.keys(r))).toEqual(rows.map(() => snapshot.columns));
    expect(rows).toEqual(snapshot.rows);
  });
});

describe("read-model options", () => {
  it("filters, orders and pages", async () => {
    await seedTables(db.database, "edge", ["permission_hierarchy", "users", "user_permissions"]);
    const ctx = db.context();
    const rows = await user_permissions_resolved.query(ctx, {
      where: { user_id: 4 },
      order: [["permission_name", "asc"]],
      limit: 2,
    });
    expect(rows.map((r) => r.permission_name)).toEqual(["SHOPPINGLIST", "SHOPPINGLIST_ITEMS_ADD"]);
    const viaQuery = await uihelper_user_permissions.query(ctx, {
      query: {
        conditions: [{ field: "user_id", operator: "=", value: "3", orNull: false }],
        order: { field: "permission_id", direction: "desc" },
        limit: 1,
      },
    });
    expect(viaQuery).toHaveLength(1);
    expect(viaQuery[0]).toMatchObject({ user_id: 3, permission_id: 30 });
  });
});
