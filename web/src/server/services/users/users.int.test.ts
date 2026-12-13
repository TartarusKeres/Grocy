// Owner WP: P2-01
import { describe, expect, it } from "vitest";

import { DEFAULT_USER_SETTINGS } from "@/server/config";
import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../../../tests/helpers";
import { verifyPassword } from "../../auth/passwords";

import {
  addUserPermission,
  createUser,
  deleteUser,
  deleteUserSetting,
  editUser,
  getUserSetting,
  getUserSettings,
  getUsersAsDto,
  listUserPermissions,
  setUserPermissions,
  setUserSetting,
} from "./index";

const fx = setupFixtureDatabase("edge");

describe("users", () => {
  it("creates a user with the default permissions", async () => {
    const ctx = fx.context({ settings: { DEFAULT_PERMISSIONS: ["STOCK", "SHOPPINGLIST"] } });
    const user = await createUser(ctx, {
      username: "dave",
      first_name: "Dave",
      last_name: null,
      password: "secret",
      picture_file_name: null,
    });
    expect(await verifyPassword("secret", user.password)).toBe(true);
    const perms = await listUserPermissions(ctx, user.id);
    const names = await createRepository(ctx).find("permission_hierarchy", {
      id: { $in: perms.map((p) => p.permission_id) },
    });
    expect(names.map((n) => n.name).sort()).toEqual(["SHOPPINGLIST", "STOCK"]);
    const [dto] = await getUsersAsDto(ctx, { where: { id: user.id } });
    expect(dto).toMatchObject({ username: "dave", display_name: "Dave" });
  });

  it("rejects a taken username", async () => {
    await expect(
      createUser(fx.context(), {
        username: "bob",
        first_name: null,
        last_name: null,
        password: "x",
        picture_file_name: null,
      }),
    ).rejects.toThrow(/UNIQUE constraint failed: users.username/);
  });

  it("edits a user, keeping the password when none is given", async () => {
    const ctx = fx.context();
    const before = await createRepository(ctx).findById("users", 3);
    await editUser(ctx, 3, {
      username: "bobby",
      first_name: "Bobby",
      last_name: "B",
      password: "",
      picture_file_name: null,
    });
    const after = await createRepository(ctx).findById("users", 3);
    expect(after).toMatchObject({ username: "bobby", first_name: "Bobby", last_name: "B" });
    expect(after?.password).toBe(before?.password);
    await editUser(ctx, 3, {
      username: "bobby",
      first_name: null,
      last_name: null,
      password: "new",
      picture_file_name: "p.png",
    });
    const changed = await createRepository(ctx).findById("users", 3);
    expect(await verifyPassword("new", changed?.password ?? null)).toBe(true);
    expect(changed?.picture_file_name).toBe("p.png");
  });

  it("fails editing or deleting a missing user", async () => {
    const input = {
      username: "x",
      first_name: null,
      last_name: null,
      password: null,
      picture_file_name: null,
    };
    await expect(editUser(fx.context(), 99, input)).rejects.toThrow("User does not exist");
    await expect(deleteUser(fx.context(), 99)).rejects.toThrow("User does not exist");
  });

  it("deletes only the users row (legacy has no cascade)", async () => {
    const ctx = fx.context();
    await deleteUser(ctx, 4);
    expect(await createRepository(ctx).findById("users", 4)).toBeNull();
    expect(await listUserPermissions(ctx, 4)).toHaveLength(3);
  });
});

describe("user settings", () => {
  it("falls back to defaults and merges stored values in place", async () => {
    const ctx = fx.context();
    expect(await getUserSetting(ctx, 1, "stock_due_soon_days")).toBe("7");
    expect(await getUserSetting(ctx, 2, "stock_due_soon_days")).toBe(5);
    expect(await getUserSetting(ctx, 1, "unknown_key")).toBeNull();
    const all = await getUserSettings(ctx, 1);
    expect(Object.keys(all)).toEqual(Object.keys(DEFAULT_USER_SETTINGS));
    expect(all.stock_due_soon_days).toBe("7");
    expect(all.night_mode).toBe("follow-system");
  });

  it("stores values as text like legacy and appends unknown keys", async () => {
    const ctx = fx.context();
    await setUserSetting(ctx, 2, "custom_b", false);
    await setUserSetting(ctx, 2, "custom_a", true);
    await setUserSetting(ctx, 2, "stock_due_soon_days", 3);
    await setUserSetting(ctx, 2, "night_mode", "");
    expect(await getUserSetting(ctx, 2, "custom_b")).toBe("0");
    expect(await getUserSetting(ctx, 2, "custom_a")).toBe("1");
    expect(await getUserSetting(ctx, 2, "stock_due_soon_days")).toBe("3");
    expect(await getUserSetting(ctx, 2, "night_mode")).toBeNull();
    const keys = Object.keys(await getUserSettings(ctx, 2));
    expect(keys.slice(-2)).toEqual(["custom_b", "custom_a"]);

    await setUserSetting(ctx, 2, "stock_due_soon_days", "9");
    const rows = await createRepository(ctx).find("user_settings", {
      user_id: 2,
      key: "stock_due_soon_days",
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ value: "9", row_updated_timestamp: "2026-01-15 12:00:00" });

    await deleteUserSetting(ctx, 2, "stock_due_soon_days");
    await deleteUserSetting(ctx, 2, "never_set");
    expect(await getUserSetting(ctx, 2, "stock_due_soon_days")).toBe(5);
  });
});

describe("permissions", () => {
  it("adds, rejects duplicates and replaces", async () => {
    const ctx = fx.context();
    await addUserPermission(ctx, 3, 2);
    await expect(addUserPermission(ctx, 3, 2)).rejects.toThrow(
      /UNIQUE constraint failed: user_permissions.user_id, user_permissions.permission_id/,
    );
    await setUserPermissions(ctx, 3, [5, 6]);
    expect((await listUserPermissions(ctx, 3)).map((p) => p.permission_id)).toEqual([5, 6]);
    await setUserPermissions(ctx, 3, []);
    expect(await listUserPermissions(ctx, 3)).toEqual([]);
  });
});
