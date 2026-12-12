import "server-only";

import type { Clock } from "@/server/contracts";

// Owner WP: P1-03

/**
 * The only module that reads the real time. All other server code uses `clock` (conventions.md).
 * `GROCY_FAKE_NOW` freezes it: `YYYY-MM-DD HH:mm:ss` (server local time, like the strings the
 * clock returns) or any ISO 8601 instant (`2026-01-15T12:00:00Z`).
 */

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** Local date `YYYY-MM-DD` (legacy `date('Y-m-d')`). */
export function formatLocalDate(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local date and time `YYYY-MM-DD HH:mm:ss` (legacy `date('Y-m-d H:i:s')`). */
export function formatLocalDateTime(date: Date): string {
  return `${formatLocalDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses a `GROCY_FAKE_NOW` value. Throws a clear error on garbage. */
export function parseFakeNow(value: string): Date {
  const text = value.trim();
  const local = LOCAL_PATTERN.exec(text);
  if (local) {
    const [y, mo, d, h, mi, s] = local.slice(1).map(Number) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    return new Date(y, mo - 1, d, h, mi, s);
  }
  const dateOnly = DATE_ONLY_PATTERN.exec(text);
  if (dateOnly) {
    const [y, mo, d] = dateOnly.slice(1).map(Number) as [number, number, number];
    return new Date(y, mo - 1, d, 0, 0, 0);
  }
  const instant = Date.parse(text);
  if (Number.isNaN(instant)) {
    throw new Error(
      `Invalid GROCY_FAKE_NOW "${value}": use "YYYY-MM-DD HH:mm:ss" or an ISO 8601 instant`,
    );
  }
  return new Date(instant);
}

/**
 * A clock. `source` returns the frozen instant, or `undefined` for the real time. It is called on
 * every read, so changing `GROCY_FAKE_NOW` between tests takes effect immediately.
 */
export function createClock(source: () => Date | undefined): Clock {
  const now = (): Date => {
    const frozen = source();
    return frozen ? new Date(frozen.getTime()) : new Date();
  };
  return {
    now,
    nowLocalString: () => formatLocalDateTime(now()),
    today: () => formatLocalDate(now()),
  };
}

/** A clock frozen at `value` (same formats as `GROCY_FAKE_NOW`). */
export function createFrozenClock(value: string | Date): Clock {
  const instant = typeof value === "string" ? parseFakeNow(value) : value;
  return createClock(() => instant);
}

let cachedRaw: string | undefined;
let cachedInstant: Date | undefined;

function fakeNowFromEnv(): Date | undefined {
  const raw = process.env.GROCY_FAKE_NOW;
  if (raw === undefined || raw.trim() === "") {
    cachedRaw = undefined;
    cachedInstant = undefined;
    return undefined;
  }
  if (raw !== cachedRaw) {
    cachedInstant = parseFakeNow(raw);
    cachedRaw = raw;
  }
  return cachedInstant;
}

/** The process-wide clock: real time unless `GROCY_FAKE_NOW` is set. */
export const clock: Clock = createClock(fakeNowFromEnv);
