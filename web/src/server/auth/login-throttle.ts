// Owner WP: FIX-007
import "server-only";

import { createLogger } from "@/server/log";

/**
 * Failed-login throttling (FIX-007, finding M1 of `reports/security-base.md`; legacy has none).
 *
 * In memory, per server process. Every login attempt counts as a failure up front (so parallel
 * guesses cannot all slip through while the password hash is checked) and a success resets the
 * counters. Once a key has used its free failures, each further attempt has to wait
 * `baseDelayMs * 2^(failures - freeFailures)` (capped) after the last one; attempts inside that
 * window are refused without checking the password and are not counted.
 */
export interface ThrottlePolicy {
  /** Failures allowed without any delay. */
  readonly freeFailures: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  /** A key without failures for this long is forgotten. */
  readonly forgetAfterMs: number;
}

/** Per username: 5 free failures, then 1 s, 2 s, 4 s … up to 15 minutes. */
export const USERNAME_POLICY: ThrottlePolicy = {
  freeFailures: 5,
  baseDelayMs: 1000,
  maxDelayMs: 15 * 60_000,
  forgetAfterMs: 24 * 3600_000,
};

/**
 * Per client address: more free failures, because a household behind one NAT (or every client
 * behind a proxy that is not listed in `REVERSE_PROXY_AUTH_TRUSTED_PROXIES`) shares one address.
 */
export const ADDRESS_POLICY: ThrottlePolicy = { ...USERNAME_POLICY, freeFailures: 20 };

export interface ThrottleKey {
  readonly key: string;
  readonly policy: ThrottlePolicy;
}

/** The throttle keys of a login attempt. */
export function loginThrottleKeys(username: string, address: string | null): ThrottleKey[] {
  return [
    { key: `user:${username.trim().toLowerCase()}`, policy: USERNAME_POLICY },
    { key: `ip:${address ?? "unknown"}`, policy: ADDRESS_POLICY },
  ];
}

interface Entry {
  failures: number;
  last: number;
}

export interface LoginThrottleOptions {
  /** Monotonic milliseconds; defaults to `performance.now()` (not the app clock, which tests fake). */
  readonly now?: () => number;
  /** Oldest keys are dropped beyond this many (memory bound against random usernames). */
  readonly maxEntries?: number;
}

const logger = createLogger("auth.login-throttle");

export class LoginThrottle {
  private readonly entries = new Map<string, Entry>();
  private readonly now: () => number;
  private readonly maxEntries: number;

  constructor(options: LoginThrottleOptions = {}) {
    this.now = options.now ?? (() => performance.now());
    this.maxEntries = options.maxEntries ?? 10_000;
  }

  /** Milliseconds until an attempt for this key is allowed again (0 = now). */
  retryAfterMs({ key, policy }: ThrottleKey): number {
    const entry = this.current(key, policy);
    if (!entry || entry.failures < policy.freeFailures) return 0;
    const delay = Math.min(
      policy.baseDelayMs * 2 ** (entry.failures - policy.freeFailures),
      policy.maxDelayMs,
    );
    return Math.max(0, Math.ceil(entry.last + delay - this.now()));
  }

  /**
   * Starts an attempt: when any key is still waiting, returns its wait in ms and records nothing;
   * otherwise counts the attempt as a failure for every key (undone by {@link succeed}) and returns 0.
   */
  begin(keys: readonly ThrottleKey[]): number {
    const wait = Math.max(0, ...keys.map((key) => this.retryAfterMs(key)));
    if (wait > 0) return wait;
    const now = this.now();
    for (const { key, policy } of keys) {
      const entry = this.current(key, policy) ?? { failures: 0, last: now };
      entry.failures += 1;
      entry.last = now;
      this.entries.delete(key);
      this.entries.set(key, entry);
      if (entry.failures === policy.freeFailures) {
        logger.warn({ key }, "Too many failed logins, throttling");
      }
    }
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    return 0;
  }

  /** A successful login: forgets the failures of every key. */
  succeed(keys: readonly ThrottleKey[]): void {
    for (const { key } of keys) this.entries.delete(key);
  }

  /** Forgets everything (tests). */
  clear(): void {
    this.entries.clear();
  }

  private current(key: string, policy: ThrottlePolicy): Entry | undefined {
    const entry = this.entries.get(key);
    if (entry && this.now() - entry.last > policy.forgetAfterMs) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }
}

/** The process-wide throttle used by `processLogin()`. */
export const loginThrottle = new LoginThrottle();
