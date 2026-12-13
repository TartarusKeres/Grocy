"use client";
// Owner WP: P1-13
/**
 * Client user-settings store: replacement for `Grocy.UserSettings` and
 * `Grocy.FrontendHelpers.SaveUserSetting` / `DeleteUserSetting` (grocy.js).
 *
 * Hydrated from the server (shell data). Writes are optimistic: the local value changes at once and
 * `PUT/DELETE /api/user/settings/{key}` runs in the background. Like legacy, a failed write keeps
 * the local value (legacy only logged the error); `onError` lets callers react.
 */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { api } from "@/client/api";

export type UserSettingValue = string | number | boolean | null;
export type UserSettings = Readonly<Record<string, UserSettingValue>>;

/** Sends a setting write to the server. Injectable for tests. */
export interface UserSettingsTransport {
  save(key: string, value: UserSettingValue): Promise<void>;
  remove(key: string): Promise<void>;
}

export const apiUserSettingsTransport: UserSettingsTransport = {
  async save(key, value) {
    await api.PUT("/user/settings/{settingKey}", {
      params: { path: { settingKey: key } },
      body: { value } as never,
    });
  },
  async remove(key) {
    await api.DELETE("/user/settings/{settingKey}", { params: { path: { settingKey: key } } });
  },
};

export interface UserSettingsStore {
  getSnapshot(): UserSettings;
  subscribe(listener: () => void): () => void;
  /** Port of `SaveUserSetting(key, value, force)`: no request when unchanged unless `force`. */
  save(key: string, value: UserSettingValue, options?: { force?: boolean }): Promise<void>;
  /** Port of `DeleteUserSetting(key)`. */
  remove(key: string): Promise<void>;
}

export function createUserSettingsStore(
  initial: UserSettings,
  transport: UserSettingsTransport = apiUserSettingsTransport,
  onError?: (error: unknown, key: string) => void,
): UserSettingsStore {
  let state: UserSettings = { ...initial };
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const report = (error: unknown, key: string) => {
    onError?.(error, key);
  };

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async save(key, value, options) {
      if (state[key] === value && !options?.force) {
        return;
      }
      state = { ...state, [key]: value };
      emit();
      try {
        await transport.save(key, value);
      } catch (error) {
        report(error, key);
      }
    },
    async remove(key) {
      const next = { ...state };
      delete next[key];
      state = next;
      emit();
      try {
        await transport.remove(key);
      } catch (error) {
        report(error, key);
      }
    },
  };
}

const UserSettingsContext = createContext<UserSettingsStore | null>(null);

export function UserSettingsProvider({
  initial,
  transport,
  children,
}: {
  initial: UserSettings;
  transport?: UserSettingsTransport;
  children: ReactNode;
}) {
  // One store per mount; later server renders do not overwrite optimistic local values.
  const [store] = useState(() => createUserSettingsStore(initial, transport));
  return <UserSettingsContext.Provider value={store}>{children}</UserSettingsContext.Provider>;
}

export function useUserSettingsStore(): UserSettingsStore {
  const store = useContext(UserSettingsContext);
  if (!store) {
    throw new Error("useUserSettings must be used inside <UserSettingsProvider>");
  }
  return store;
}

/** All settings plus `save` / `remove`. Re-renders on every change. */
export function useUserSettings() {
  const store = useUserSettingsStore();
  const settings = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return useMemo(
    () => ({ settings, save: store.save, remove: store.remove }),
    [settings, store],
  );
}

/** One setting and its setter: `const [value, setValue] = useUserSetting("night_mode")`. */
export function useUserSetting(key: string) {
  const { settings, save } = useUserSettings();
  const set = useCallback(
    (value: UserSettingValue, options?: { force?: boolean }) => save(key, value, options),
    [key, save],
  );
  return [settings[key] ?? null, set] as const;
}
