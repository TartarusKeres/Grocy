// Owner WP: P6-01
/**
 * Keep screen on (port of `public/js/grocy_wakelockhandling.js`). Legacy used NoSleep.js; this
 * uses the Screen Wake Lock API (decision `p6-01-wake-lock-api`).
 */

/** `keep_screen_on`, or `keep_screen_on_when_fullscreen_card` while a fullscreen card is shown. */
export function wantsWakeLock(
  keepScreenOn: boolean,
  keepScreenOnWhenFullscreenCard: boolean,
  fullscreenCard: boolean,
): boolean {
  return keepScreenOn || (keepScreenOnWhenFullscreenCard && fullscreenCard);
}

interface WakeLockSentinelLike {
  readonly released: boolean;
  release(): Promise<void>;
}
interface WakeLockLike {
  request(type: "screen"): Promise<WakeLockSentinelLike>;
}

/**
 * Holds a screen wake lock while `enable()`d. The browser drops it when the page is hidden; it is
 * requested again when the page becomes visible or on the next click (some browsers need a gesture).
 */
export class ScreenWakeLock {
  private sentinel: WakeLockSentinelLike | null = null;
  private wanted = false;
  private pending = false;

  constructor(private readonly wakeLock: WakeLockLike | undefined) {}

  get active(): boolean {
    return this.sentinel !== null && !this.sentinel.released;
  }

  enable(): void {
    this.wanted = true;
    this.acquire();
  }

  disable(): void {
    this.wanted = false;
    const sentinel = this.sentinel;
    this.sentinel = null;
    if (sentinel && !sentinel.released) void sentinel.release().catch(() => undefined);
  }

  /** Re-acquires after visibility changes or a user gesture, if still wanted. */
  acquire(): void {
    if (!this.wanted || this.active || this.pending || !this.wakeLock) return;
    this.pending = true;
    this.wakeLock
      .request("screen")
      .then((sentinel) => {
        this.pending = false;
        if (this.wanted) this.sentinel = sentinel;
        else void sentinel.release().catch(() => undefined);
      })
      .catch(() => {
        this.pending = false; // not allowed yet (no gesture, hidden page): retried later
      });
  }
}
