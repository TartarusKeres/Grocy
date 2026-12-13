"use client";
// Owner WP: P6-01
/**
 * Global client behaviours of every authenticated page (legacy `grocy_dbchangedhandling.js`,
 * `grocy_wakelockhandling.js`, `grocy_clock.js`, the dirty-form tracking of `grocy.js` and the
 * `<link rel="manifest">` of `layout/default.blade.php`). Mounted once in `(app)/layout.tsx`.
 */
import "./runtime.css";

import { format } from "date-fns";
import { Clock } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { api, basePath } from "@/client/api";
import { boolVal } from "@/components/layout/night-mode";
import { useUserSetting } from "@/components/providers/user-settings";
import { formatPrintTimestamp } from "@/lib/format";

import {
  ACTIVITY_EVENTS,
  DB_CHANGED_POLL_INTERVAL_MS,
  evaluatePoll,
  parseChangedTime,
  type AutoReloadState,
} from "./auto-reload";
import { hasDirtyForm, trackDirtyForms } from "./dirty-forms";
import { isFullscreenCard, useFullscreenCard } from "./fullscreen-card";
import { manifestHref, pageTitleOf } from "./manifest";
import { ScreenWakeLock, wantsWakeLock } from "./wake-lock";

/** Fetches the DB changed time; NaN on failure (legacy logs the error and carries on). */
async function fetchChangedTime(): Promise<number> {
  try {
    const { data } = await api.GET("/system/db-changed-time");
    return parseChangedTime(data?.changed_time);
  } catch {
    return Number.NaN;
  }
}

/** Auto reload on external DB change (`auto_reload_on_db_change`). Polls only while enabled. */
export function AutoReload({ reload = () => window.location.reload() }: { reload?: () => void }) {
  const [setting] = useUserSetting("auto_reload_on_db_change");
  const enabled = boolVal(setting);
  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  useEffect(() => {
    if (!enabled) return;
    let lastActivity = Date.now();
    const onActivity = () => {
      lastActivity = Date.now();
    };
    for (const type of ACTIVITY_EVENTS)
      window.addEventListener(type, onActivity, { passive: true });

    let state: AutoReloadState = { knownChangedTime: Number.NaN };
    let cancelled = false;
    const poll = async () => {
      const changedTime = await fetchChangedTime();
      if (cancelled) return;
      const result = evaluatePoll(state, {
        changedTime,
        idleMs: Date.now() - lastActivity,
        enabled: true,
        dirtyForm: hasDirtyForm(),
        fullscreenCard: isFullscreenCard(),
      });
      state = result.state;
      if (result.reload) reloadRef.current();
    };
    void poll();
    const timer = window.setInterval(() => void poll(), DB_CHANGED_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity);
    };
  }, [enabled]);
  return null;
}

/** Keep screen on (`keep_screen_on`, `keep_screen_on_when_fullscreen_card`). */
export function KeepScreenOn() {
  const [always] = useUserSetting("keep_screen_on");
  const [onFullscreenCard] = useUserSetting("keep_screen_on_when_fullscreen_card");
  const fullscreenCard = useFullscreenCard();
  const want = wantsWakeLock(boolVal(always), boolVal(onFullscreenCard), fullscreenCard);
  const [lock] = useState(
    () => new ScreenWakeLock(typeof navigator === "undefined" ? undefined : navigator.wakeLock),
  );

  useEffect(() => {
    if (!want) {
      lock.disable();
      return;
    }
    lock.enable();
    const retry = () => {
      if (document.visibilityState === "visible") lock.acquire();
    };
    document.addEventListener("visibilitychange", retry);
    document.addEventListener("click", retry);
    return () => {
      document.removeEventListener("visibilitychange", retry);
      document.removeEventListener("click", retry);
    };
  }, [want, lock]);

  useEffect(() => () => lock.disable(), [lock]);
  return null;
}

/** moment `LLLL` in English: `Sunday, December 13, 2026 6:00 AM`. */
export function formatClockLong(date: Date): string {
  return format(date, "EEEE, MMMM d, yyyy h:mm a");
}

/**
 * Header clock (`show_clock_in_header`): ticks every second inside the shell's
 * `[data-slot=header-clock]` (legacy `#clock-small` below `sm`, `#clock-big` from `sm`).
 */
export function HeaderClock() {
  const [setting] = useUserSetting("show_clock_in_header");
  const show = boolVal(setting);
  const seconds = useSyncExternalStore(
    show ? subscribeSecondTicks : subscribeNothing,
    show ? currentSecond : noSecond,
    noSecond,
  );
  if (!show || seconds === null) return null;
  // The slot is rendered by the shell's top bar in the same commit: found from the next tick on.
  const slot = document.querySelector("[data-slot=header-clock]");
  if (!slot) return null;
  const now = new Date(seconds * 1000);
  return createPortal(
    <span className="inline-flex items-center gap-1" data-testid="header-clock">
      <Clock aria-hidden="true" className="size-4" />
      <span className="sm:hidden">{formatPrintTimestamp(now)}</span>
      <span className="max-sm:hidden">{formatClockLong(now)}</span>
    </span>,
    slot,
  );
}

function subscribeSecondTicks(listener: () => void): () => void {
  const timer = window.setInterval(listener, 1000);
  return () => window.clearInterval(timer);
}

function subscribeNothing(): () => void {
  return () => undefined;
}

function noSecond(): null {
  return null;
}

function currentSecond(): number {
  return Math.floor(Date.now() / 1000);
}

/** Marks forms dirty on input (legacy `form.is-dirty`). */
export function DirtyFormTracker() {
  useEffect(() => trackDirtyForms(), []);
  return null;
}

/** `<link rel="manifest">` of the current page (title and URL), updated on navigation. */
export function ManifestLink() {
  const pathname = usePathname();
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    const update = () =>
      setHref(
        manifestHref(
          basePath,
          pageTitleOf(document.title),
          `${window.location.pathname}${window.location.search}`,
        ),
      );
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [pathname]);

  return href ? <link rel="manifest" href={href} /> : null;
}

export function RuntimeBehaviours() {
  return (
    <>
      <DirtyFormTracker />
      <AutoReload />
      <KeepScreenOn />
      <HeaderClock />
      <ManifestLink />
    </>
  );
}
