"use client";
// Owner WP: P1-13
/**
 * Keeps the `dark` class on <html> in step with the night-mode user settings: port of the
 * `CheckNightMode` interval, the `prefers-color-scheme` follow and the "changed → save
 * `night_mode_enabled_internal`" step of grocy_nightmode.js. The first paint is handled by the
 * inline script of the root layout (`nightModeInitScript`).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { boolVal, computeNightMode } from "@/components/layout/night-mode";

import { useUserSettings } from "./user-settings";

/** Legacy: every 60 s in production, every 4 s otherwise; 60 s is enough for a time range. */
const RECHECK_MS = 60_000;

const NightModeContext = createContext(false);

/** Whether night mode is currently on. */
export function useNightMode(): boolean {
  return useContext(NightModeContext);
}

function currentlyDark(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("dark");
}

export function NightModeProvider({
  authenticated,
  children,
}: {
  authenticated: boolean;
  children: ReactNode;
}) {
  const { settings, save } = useUserSettings();
  const [dark, setDark] = useState(currentlyDark);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const check = () => {
      const next = computeNightMode(settings, new Date(), media.matches, authenticated);
      if (next === null) {
        return; // invalid time range: keep the current state (legacy returns early)
      }
      document.documentElement.classList.toggle("dark", next);
      setDark(next);
      if (authenticated && boolVal(settings.night_mode_enabled_internal) !== next) {
        void save("night_mode_enabled_internal", next, { force: true });
      }
    };
    check();
    const timer = window.setInterval(check, RECHECK_MS);
    media.addEventListener("change", check);
    return () => {
      window.clearInterval(timer);
      media.removeEventListener("change", check);
    };
  }, [settings, save, authenticated]);

  return <NightModeContext.Provider value={dark}>{children}</NightModeContext.Provider>;
}
