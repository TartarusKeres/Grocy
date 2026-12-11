import "server-only";

/**
 * Clock contract (frozen after GATE-1). Implemented by `@/server/clock` (P1-03).
 *
 * Server code never calls `new Date()` or `Date.now()` (lint rule): oracle parity depends on a
 * clock that tests can freeze (`GROCY_FAKE_NOW`, the fixture instant).
 * All strings are in the **local time of the server's time zone**, like SQLite's
 * `datetime('now', 'localtime')` in legacy (data-model.md).
 */
export interface Clock {
  /** The current instant. */
  now(): Date;
  /** The current local date and time, `YYYY-MM-DD HH:mm:ss` (legacy `date('Y-m-d H:i:s')`). */
  nowLocalString(): string;
  /** The current local date, `YYYY-MM-DD` (legacy `date('Y-m-d')`). */
  today(): string;
}
