// Owner WP: P2-12
import "server-only";

import { stored } from "@/server/services/products";
import { sqliteRealToText } from "@/server/services/quantity-units";

/** SQL helpers for the meal plan triggers and views (raw stored values, SQLite semantics). */

/** SQLite `CAST(x AS TEXT)` (NULL stays NULL; reals render like SQLite). */
export function castText(value: unknown): string | null {
  const v = stored(value);
  if (v === null) return null;
  if (typeof v === "string") return v;
  return Number.isInteger(v) && Math.abs(v) < 2 ** 63 ? String(v) : sqliteRealToText(v);
}

const MS_PER_DAY = 86_400_000;
const UNIX_EPOCH_JD = 2_440_587.5;

/**
 * Parses a SQLite date/time value (the subset of `sqlite3`'s date.c that grocy can store) into
 * epoch milliseconds (UTC, no time zone applied), or null when SQLite would return NULL.
 * Accepted: `YYYY-MM-DD[( |T)HH:MM[:SS[.SSS]]][±HH:MM|Z]` with optional trailing spaces, a bare
 * `HH:MM[:SS]` (date 2000-01-01) and Julian day numbers (numeric values or numeric text).
 */
export function parseSqliteDate(value: unknown): number | null {
  const v = stored(value);
  if (v === null) return null;
  if (typeof v === "number") return fromJulianDay(v);
  const numeric = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/.exec(v);
  if (numeric) return fromJulianDay(Number(v));
  const time = String.raw`(\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?`;
  const zone = String.raw`\s*(?:(Z|z)|([+-])(\d{2}):(\d{2}))?`;
  const full = new RegExp(String.raw`^(-?\d{4})-(\d{2})-(\d{2})(?:(?:\s+|T)${time})?${zone}\s*$`);
  const m = full.exec(v);
  if (m) {
    const [, y, mo, d, h, mi, s, frac, , sign, zh, zm] = m;
    return compose(
      Number(y),
      Number(mo),
      Number(d),
      h ?? "0",
      mi ?? "0",
      s ?? "0",
      frac,
      sign,
      zh,
      zm,
    );
  }
  const onlyTime = new RegExp(String.raw`^${time}${zone}\s*$`).exec(v);
  if (onlyTime) {
    const [, h, mi, s, frac, , sign, zh, zm] = onlyTime;
    return compose(2000, 1, 1, h!, mi!, s ?? "0", frac, sign, zh, zm);
  }
  return null;
}

function fromJulianDay(jd: number): number | null {
  // date.c: Julian day numbers outside 0..5373484.5 (year 9999) are rejected.
  if (!(jd >= 0 && jd <= 5_373_484.5)) return null;
  return Math.round((jd - UNIX_EPOCH_JD) * MS_PER_DAY);
}

function compose(
  y: number,
  mo: number,
  d: number,
  h: string,
  mi: string,
  s: string,
  frac: string | undefined,
  sign: string | undefined,
  zh: string | undefined,
  zm: string | undefined,
): number | null {
  const hour = Number(h);
  const minute = Number(mi);
  const second = Number(s);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  if (hour > 24 || minute > 59 || second > 59) return null;
  const date = new Date(0);
  // Like computeJD: out-of-range days roll over into the next month (2026-02-30 = 2026-03-02).
  date.setUTCFullYear(y, mo - 1, d);
  date.setUTCHours(hour, minute, second, frac ? Math.round(Number(frac) * 1000) : 0);
  let ms = date.getTime();
  if (sign && zh !== undefined && zm !== undefined) {
    const offset = (Number(zh) * 60 + Number(zm)) * 60_000;
    ms += sign === "+" ? -offset : offset;
  }
  return Number.isNaN(ms) ? null : ms;
}

/** SQLite `STRFTIME('%Y-%W', x)`: year and Monday-based week of the year (00-53). */
export function strftimeYearWeek(value: unknown): string | null {
  const ms = parseSqliteDate(value);
  if (ms === null) return null;
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const start = new Date(0);
  start.setUTCFullYear(year, 0, 1);
  const yday = Math.floor((ms - start.getTime()) / MS_PER_DAY);
  const wd = (date.getUTCDay() + 6) % 7; // 0 = Monday
  const week = Math.floor((yday + 7 - wd) / 7);
  const y = year < 0 ? `-${String(-year).padStart(4, "0")}` : String(year).padStart(4, "0");
  return `${y}-${String(week).padStart(2, "0")}`;
}

/** SQLite `LTRIM(x, '0')`. */
export function ltrimZeros(value: string | null): string | null {
  return value === null ? null : value.replace(/^0+/, "");
}

/** The name of the internal week recipe of a day: `LTRIM(STRFTIME('%Y-%W', day), '0')`. */
export function mealPlanWeekName(day: unknown): string | null {
  return ltrimZeros(strftimeYearWeek(day));
}

/** The name of a meal plan entry's shadow recipe: `CAST(day AS TEXT) || '#' || CAST(id AS TEXT)`. */
export function mealPlanShadowName(day: unknown, id: unknown): string | null {
  const d = castText(day);
  const i = castText(id);
  return d === null || i === null ? null : `${d}#${i}`;
}
