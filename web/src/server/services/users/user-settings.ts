// Owner WP: P2-01
import "server-only";

import { DEFAULT_USER_SETTINGS } from "@/server/config";
import type { RequestContext, UserSettingValue } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

/**
 * Port of `UsersService::GetUserSetting`: the stored value (always a string, `''` read as null),
 * else the default from `DEFAULT_USER_SETTINGS` (typed: number, boolean, string), else null.
 */
export async function getUserSetting(
  ctx: RequestContext,
  userId: number,
  key: string,
): Promise<UserSettingValue> {
  const row = await createRepository(ctx).findOne("user_settings", { user_id: userId, key });
  if (row) return row.value ?? null;
  return Object.hasOwn(DEFAULT_USER_SETTINGS, key) ? DEFAULT_USER_SETTINGS[key]! : null;
}

/**
 * Port of `UsersService::GetUserSettings`: `array_merge(defaults, stored)`. Default keys come
 * first in their order (a stored value replaces the default in place), then stored keys without a
 * default, in `id` order.
 */
export async function getUserSettings(
  ctx: RequestContext,
  userId: number,
): Promise<Record<string, UserSettingValue>> {
  const rows = await createRepository(ctx).find("user_settings", { user_id: userId });
  const settings: Record<string, UserSettingValue> = { ...DEFAULT_USER_SETTINGS };
  for (const row of rows) settings[row.key] = row.value ?? null;
  return settings;
}

/** A value as legacy binds it to the TEXT column `user_settings.value` (PDO string binding). */
export function storedSettingValue(value: UserSettingValue): string | null {
  if (value === null) return null;
  // Verified on the legacy oracle: true is stored as "1", false as "0".
  if (typeof value === "boolean") return value ? "1" : "0";
  return String(value);
}

/**
 * Port of `UsersService::SetUserSetting`: updates the row (and `row_updated_timestamp`) or
 * inserts one. Values are stored as text like legacy (see {@link storedSettingValue}).
 */
export async function setUserSetting(
  ctx: RequestContext,
  userId: number,
  key: string,
  value: UserSettingValue,
): Promise<void> {
  const repo = createRepository(ctx);
  const stored = storedSettingValue(value);
  const updated = await repo.update(
    "user_settings",
    { user_id: userId, key },
    { value: stored, row_updated_timestamp: ctx.clock.nowLocalString() },
  );
  if (updated === 0) {
    await repo.insert("user_settings", { user_id: userId, key, value: stored });
  }
}

/** Port of `UsersService::DeleteUserSetting`. Deleting a missing setting is not an error. */
export async function deleteUserSetting(
  ctx: RequestContext,
  userId: number,
  key: string,
): Promise<void> {
  await createRepository(ctx).delete("user_settings", { user_id: userId, key });
}
