// Owner WP: P2-07
import "server-only";

import type { Clock } from "@/server/contracts";

/**
 * Generates a booking id: `transaction_id`, `correlation_id` and `stock_id` (legacy `uniqid()`).
 * `prefix` is prepended like `uniqid('x')` (label-per-unit stock ids).
 */
export type NewBookingId = (prefix?: string) => string;

/** Options shared by the booking services. Tests inject a deterministic {@link NewBookingId}. */
export interface BookingOptions {
  newId?: NewBookingId;
}

let lastMicros = 0;

/**
 * Port of PHP `uniqid($prefix)`: 8 hex digits of seconds and 5 of microseconds of the current time.
 * Legacy `uniqid()` busy-waits for the next microsecond; here the value is strictly increasing per
 * process instead (the clock only has millisecond resolution and may be frozen in tests), so ids
 * stay unique and sort in creation order like legacy (`stock_splits` keeps the smallest stock_id).
 */
export function createUniqid(clock: Clock): NewBookingId {
  return (prefix = "") => {
    const micros = Math.max(clock.now().getTime() * 1000, lastMicros + 1);
    lastMicros = micros;
    const seconds = Math.floor(micros / 1_000_000);
    const usec = micros % 1_000_000;
    return `${prefix}${seconds.toString(16).padStart(8, "0")}${usec.toString(16).padStart(5, "0")}`;
  };
}

/** A deterministic id sequence for tests: `<prefix>id0001`, `<prefix>id0002`, … */
export function sequentialIds(start = 1): NewBookingId {
  let n = start;
  return (prefix = "") => `${prefix}id${String(n++).padStart(4, "0")}`;
}
