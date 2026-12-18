// Owner WP: ADD-001
"use client";

/**
 * Browser-storage backed state of the quick scan page: mode and Auto per device (localStorage),
 * the session log per tab (sessionStorage). `useSyncExternalStore` keeps server and first client
 * render on the fallback and switches to the stored value after hydration.
 */
import { useCallback, useSyncExternalStore } from "react";

type Area = "local" | "session";

const listeners = new Map<string, Set<() => void>>();

function storage(area: Area): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return area === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function notify(key: string) {
  for (const fn of listeners.get(key) ?? []) fn();
}

export function readStored(area: Area, key: string): string | null {
  return storage(area)?.getItem(key) ?? null;
}

export function writeStored(area: Area, key: string, value: string | null): void {
  const s = storage(area);
  if (!s) return;
  try {
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
  } catch {
    // Quota or private mode: the value lives until the next render only.
  }
  notify(`${area}:${key}`);
}

/** The raw stored string (null when unset) and a setter. */
export function useStoredString(
  area: Area,
  key: string,
): [string | null, (value: string | null) => void] {
  const id = `${area}:${key}`;
  const subscribe = useCallback(
    (fn: () => void) => {
      let set = listeners.get(id);
      if (!set) listeners.set(id, (set = new Set()));
      set.add(fn);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) fn();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        set.delete(fn);
        window.removeEventListener("storage", onStorage);
      };
    },
    [id, key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => readStored(area, key),
    () => null,
  );
  const set = useCallback((v: string | null) => writeStored(area, key, v), [area, key]);
  return [value, set];
}

export const STORAGE_KEYS = {
  mode: "grocy.scan.mode",
  auto: "grocy.scan.auto",
  log: "grocy.scan.log",
} as const;
