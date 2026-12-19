// Owner WP: ADD-002
/**
 * In-app history tracking for Back and Cancel (ADD-002). Every `history.pushState` call (what
 * next/link and `router.push` do) stores an index one higher than the current entry's in the
 * entry's state; `replaceState` keeps the current index. Index 0 is the first entry the app saw in
 * this tab, so an index above 0 means the previous history entry is an app page and `router.back()`
 * stays inside the app. A landing from another site, a bookmark or a new tab has no index: Back then
 * uses the screen's fallback link instead.
 *
 * Kept in `history.state` rather than sessionStorage (decision add-002-history-index): it follows
 * the browser's own back/forward moves, so it never drifts from the real history stack.
 */

export const HISTORY_INDEX_KEY = "__grocyNavIndex";

declare global {
  interface Window {
    __grocyHistoryTracker?: true;
  }
}

/** The index of the current history entry (0 when the app did not create it). */
export function currentHistoryIndex(): number {
  if (typeof window === "undefined") return 0;
  const state: unknown = window.history.state;
  if (state && typeof state === "object") {
    const value = (state as Record<string, unknown>)[HISTORY_INDEX_KEY];
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
}

/** Whether the previous history entry is an app page. */
export function canGoBackInApp(): boolean {
  return currentHistoryIndex() > 0;
}

function withIndex(data: unknown, index: number): unknown {
  if (data === null || data === undefined) return { [HISTORY_INDEX_KEY]: index };
  if (typeof data !== "object") return data;
  return { ...(data as Record<string, unknown>), [HISTORY_INDEX_KEY]: index };
}

/** Wraps `pushState`/`replaceState` once per document. Idempotent. */
export function installHistoryTracker(): void {
  if (typeof window === "undefined" || window.__grocyHistoryTracker) return;
  window.__grocyHistoryTracker = true;
  const { history } = window;
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  history.pushState = (data: unknown, unused: string, url?: string | URL | null) => {
    push(withIndex(data, currentHistoryIndex() + 1), unused, url);
  };
  history.replaceState = (data: unknown, unused: string, url?: string | URL | null) => {
    replace(withIndex(data, currentHistoryIndex()), unused, url);
  };
  // Mark the entry the app was loaded on, keeping an index it already had (reload).
  replace(withIndex(history.state, currentHistoryIndex()), "");
}
