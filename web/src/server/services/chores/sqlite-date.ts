// Owner WP: P2-13
import "server-only";

import type { StoredValue } from "@/server/services/quantity-units";

/**
 * SQLite's `DATETIME()` / `STRFTIME()` for the inputs and modifiers the chore views use
 * (src/date.c semantics): dates are parsed as `YYYY-MM-DD[( |T)HH:MM[:SS[.fff]]]`, a time alone
 * is on 2000-01-01, a number is a Julian day; invalid input or a NULL argument gives NULL.
 * Arithmetic runs on integer milliseconds like SQLite's `iJD`; month and year steps overflow the
 * day (Jan 31 + 1 month = Mar 3), seconds are truncated on output.
 */

const MS_PER_DAY = 86_400_000;
/** `iJD` of the Unix epoch (JD 2440587.5 in milliseconds). */
const UNIX_EPOCH_IJD = 210_866_760_000_000;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

function fromParts(y: number, mo: number, d: number, h = 0, mi = 0, ms = 0): number {
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d);
  date.setUTCHours(h, mi, 0, 0);
  return date.getTime() + ms;
}

const TIME = String.raw`(\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?\s*(?:([+-])(\d{2}):(\d{2})|Z)?`;
const DATE_RE = new RegExp(String.raw`^\s*(\d{4})-(\d{2})-(\d{2})(?:[\sT]+(?:${TIME}))?\s*$`, "i");
const TIME_RE = new RegExp(String.raw`^\s*${TIME}\s*$`, "i");

function timeMs(h: string, mi: string, s?: string, frac?: string): number | null {
  const hours = Number(h);
  const minutes = Number(mi);
  const seconds = Number(s ?? 0) + Number(frac ?? 0);
  if (hours > 24 || minutes > 59 || seconds >= 60) return null;
  return Math.round(seconds * 1000);
}

function tzOffsetMs(sign?: string, th?: string, tm?: string): number {
  if (!sign) return 0;
  const offset = (Number(th) * 60 + Number(tm)) * 60_000;
  // "+05:00" means local = UTC + 5h, so the UTC instant is earlier.
  return sign === "+" ? -offset : offset;
}

/** Milliseconds since the Unix epoch (wall clock as UTC) of a SQLite time value, or null. */
export function parseSqliteTime(value: StoredValue): number | null {
  if (value === null) return null;
  if (typeof value === "number") return Math.round(value * MS_PER_DAY) - UNIX_EPOCH_IJD;
  const date = DATE_RE.exec(value);
  if (date) {
    const [, y, mo, d, h, mi, s, frac, sign, th, tm] = date;
    const month = Number(mo);
    const day = Number(d);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    if (h === undefined) {
      // A trailing "T"/space without a valid time is invalid; the regex makes the time optional
      // only as a whole, so "2026-01-01 x" never matches.
      return fromParts(Number(y), month, day);
    }
    const ms = timeMs(h, mi!, s, frac);
    if (ms === null) return null;
    return fromParts(Number(y), month, day, Number(h), Number(mi)) + ms + tzOffsetMs(sign, th, tm);
  }
  const time = TIME_RE.exec(value);
  if (time) {
    const [, h, mi, s, frac, sign, th, tm] = time;
    const ms = timeMs(h!, mi!, s, frac);
    if (ms === null) return null;
    return fromParts(2000, 1, 1, Number(h), Number(mi)) + ms + tzOffsetMs(sign, th, tm);
  }
  if (/^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.test(value)) {
    return parseSqliteTime(Number(value));
  }
  return null;
}

const UNIT_MS: Record<string, number> = {
  day: MS_PER_DAY,
  hour: 3_600_000,
  minute: 60_000,
  second: 1000,
};

/** Applies one modifier; null when SQLite rejects it. */
function applyModifier(ms: number, modifier: string): number | null {
  const text = modifier.trim().toLowerCase();
  if (text === "start of month" || text === "start of year" || text === "start of day") {
    const date = new Date(ms);
    const y = date.getUTCFullYear();
    if (text === "start of day") return fromParts(y, date.getUTCMonth() + 1, date.getUTCDate());
    return fromParts(y, text === "start of year" ? 1 : date.getUTCMonth() + 1, 1);
  }
  const weekday = /^weekday ([0-6])(\.0*)?$/.exec(text);
  if (weekday) {
    const target = Number(weekday[1]);
    const current = new Date(ms).getUTCDay();
    return ms + ((target - current + 7) % 7) * MS_PER_DAY;
  }
  const step =
    /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*(day|hour|minute|second|month|year)s?$/.exec(
      text,
    );
  if (!step) return null;
  const amount = Number(step[1]);
  const unit = step[2]!;
  if (unit === "month" || unit === "year") {
    const date = new Date(ms);
    const whole = Math.trunc(amount);
    const months = unit === "month" ? whole : whole * 12;
    const shifted = fromParts(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1 + months,
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds() * 1000 + date.getUTCMilliseconds(),
    );
    const rest = amount - whole;
    if (rest === 0) return shifted;
    // SQLite: a fractional month is 30 days, a fractional year 365 days.
    const days = unit === "month" ? 30 : 365;
    return shifted + Math.round(rest * days * MS_PER_DAY);
  }
  const factor = UNIT_MS[unit]!;
  const delta = amount * factor;
  return ms + Math.trunc(delta + (delta < 0 ? -0.5 : 0.5));
}

/** Milliseconds after applying `modifiers`, or null (any NULL argument gives NULL). */
export function sqliteTime(value: StoredValue, ...modifiers: StoredValue[]): number | null {
  let ms = parseSqliteTime(value);
  for (const modifier of modifiers) {
    if (ms === null || modifier === null) return null;
    ms = applyModifier(ms, String(modifier));
  }
  return ms;
}

function formatDate(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function formatTime(ms: number): string {
  const d = new Date(ms);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** SQLite `DATETIME(value, ...modifiers)`. */
export function sqliteDatetime(value: StoredValue, ...modifiers: StoredValue[]): string | null {
  const ms = sqliteTime(value, ...modifiers);
  return ms === null ? null : `${formatDate(ms)} ${formatTime(ms)}`;
}

/** SQLite `STRFTIME('%Y-%m-%d', value)`. */
export function sqliteDate(value: StoredValue): string | null {
  const ms = sqliteTime(value);
  return ms === null ? null : formatDate(ms);
}

/** SQLite `STRFTIME('%H:%M:%S', value)`. */
export function sqliteTimeOfDay(value: StoredValue): string | null {
  const ms = sqliteTime(value);
  return ms === null ? null : formatTime(ms);
}

/** SQLite `JULIANDAY(value)` (`iJD / 86400000.0`, the same double SQLite computes). */
export function sqliteJulianDay(value: StoredValue): number | null {
  const ms = parseSqliteTime(value);
  return ms === null ? null : (ms + UNIX_EPOCH_IJD) / MS_PER_DAY;
}

/** SQLite `CAST(x AS TEXT)` of a number in a modifier string. */
export function sqliteNumberText(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(15)));
}
