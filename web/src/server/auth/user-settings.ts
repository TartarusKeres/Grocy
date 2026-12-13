// Owner WP: P1-09
import "server-only";

import { DEFAULT_USER_SETTINGS } from "@/server/config";
import type { RequestContext, UserSettingsReader, UserSettingValue } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

/**
 * Port of `UsersService::GetUserSetting` for one user: the stored value, else the legacy default
 * (`config-dist.php`), else null. Values are cached per reader (one request), like the legacy
 * static cache. Without a user every key resolves to its default.
 */
export function createUserSettingsReader(
  ctx: RequestContext,
  userId: number | null,
): UserSettingsReader {
  const cache = new Map<string, Promise<UserSettingValue>>();
  const load = async (key: string): Promise<UserSettingValue> => {
    if (userId !== null) {
      const row = await createRepository(ctx).findOne("user_settings", { user_id: userId, key });
      if (row) return row.value;
    }
    return Object.hasOwn(DEFAULT_USER_SETTINGS, key) ? DEFAULT_USER_SETTINGS[key]! : null;
  };
  return {
    get(key) {
      let value = cache.get(key);
      if (!value) {
        value = load(key);
        cache.set(key, value);
      }
      return value;
    },
  };
}
