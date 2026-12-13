// Owner WP: P2-05
import "server-only";

import { stored } from "@/server/services/products";
import { compareStored, sqlEquals, type StoredValue } from "@/server/services/quantity-units";

/** SQL value helpers for the stock views (raw stored values, SQLite semantics). */

export type Raw = Readonly<Record<string, unknown>>;

/** Column `c` of a raw row as SQLite sees it. */
export function col(row: Raw | undefined, c: string): StoredValue {
  return row ? stored(row[c]) : null;
}

/** SQLite's numeric value of text in arithmetic: its longest numeric prefix, else 0. */
function textToNumber(text: string): number {
  const match = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(text);
  return match ? Number(match[0]) : 0;
}

/** A value as an arithmetic operand (NULL stays NULL, text uses its numeric prefix). */
export function num(value: StoredValue): number | null {
  if (value === null) return null;
  return typeof value === "number" ? value : textToNumber(value);
}

/** SQL `a * b` (NULL if either is NULL). */
export function mul(a: StoredValue, b: StoredValue): number | null {
  const x = num(a);
  const y = num(b);
  return x === null || y === null ? null : x * y;
}

/** SQL `a / b` (NULL if either is NULL or b is 0). */
export function div(a: StoredValue, b: StoredValue): number | null {
  const x = num(a);
  const y = num(b);
  return x === null || y === null || y === 0 ? null : x / y;
}

/** SQL `IFNULL(a, b)`. */
export function ifNull<A extends StoredValue, B extends StoredValue>(a: A | null, b: B): A | B {
  return a === null ? b : a;
}

/** SQL `SUM(x)`: NULLs ignored, NULL when no value is left. */
export function sum(values: readonly StoredValue[]): number | null {
  let total: number | null = null;
  for (const v of values) {
    const n = num(v);
    if (n !== null) total = (total ?? 0) + n;
  }
  return total;
}

/** SQL `MIN(x)` / `MAX(x)`: NULLs ignored, SQLite type order. */
export function min(values: readonly StoredValue[]): StoredValue {
  let best: StoredValue = null;
  for (const v of values) {
    if (v !== null && (best === null || compareStored(v, best) < 0)) best = v;
  }
  return best;
}

export function max(values: readonly StoredValue[]): StoredValue {
  let best: StoredValue = null;
  for (const v of values) {
    if (v !== null && (best === null || compareStored(v, best) > 0)) best = v;
  }
  return best;
}

/** SQL `ROUND(x, 2)` (SQLite rounds the exact decimal value half away from zero). */
export function round2(value: number | null): number | null {
  if (value === null) return null;
  return Math.sign(value) * Number(Math.abs(value).toFixed(2));
}

/** SQL `a = b` for the integer/flag literals of the view SQL (`open = 1`, `active = 1`). */
export function is(value: StoredValue, literal: number): boolean {
  return sqlEquals(value, literal);
}

/** SQL `a > 0` (NULL is false, text is greater than any number). */
export function gtZero(value: StoredValue): boolean {
  if (value === null) return false;
  return typeof value === "string" ? true : value > 0;
}

/** A GROUP BY key: NULLs group together, `1` = `1.0`, numbers never equal text. */
export function groupKey(values: readonly StoredValue[]): string {
  return JSON.stringify(
    values.map((v) => (v === null ? null : typeof v === "number" ? v : `s:${v}`)),
  );
}

/** SQL `x LIKE 'x%'` (ASCII case-insensitive; NULL is false). */
export function startsWithX(value: StoredValue): boolean {
  if (value === null) return false;
  const text = String(value);
  return text.startsWith("x") || text.startsWith("X");
}

/** SQLite `JULIANDAY(text)` for the date formats grocy stores (`YYYY-MM-DD[ HH:MM[:SS]]`). */
export function julianDay(value: StoredValue): number | null {
  if (value === null) return null;
  if (typeof value === "number") return value;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?$/.exec(
    value.trim(),
  );
  if (!m) return null;
  const [, y, mo, d, h = "0", mi = "0", s = "0", frac = ""] = m;
  const ms = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  if (Number.isNaN(ms)) return null;
  return ms / 86_400_000 + 2_440_587.5 + (frac ? Number(frac) / 86_400 : 0);
}

/** SQLite `CAST(x AS INT)`. */
export function castInt(value: unknown): number {
  const v = stored(value);
  if (v === null) return 0;
  if (typeof v === "number") return Math.trunc(v);
  const match = /^\s*[+-]?\d+/.exec(v);
  return match ? Number(match[0]) : 0;
}

/** Output a value per data-model.md (`''` → `null`). */
export function out(value: StoredValue): StoredValue {
  return value === "" ? null : value;
}
