// Owner WP: P2-04
import "server-only";

import type { StoredValue } from "@/server/services/quantity-units";

/** SQL value helpers for the product hooks (raw stored values, SQLite semantics). */

/** A stored value as SQLite sees it (booleans as 0/1, `undefined` as NULL). */
export function stored(value: unknown): StoredValue {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return String(value);
}

/** SQL `a != b`: NULL makes it false; values of different storage classes always differ. */
export function sqlNotEquals(a: unknown, b: unknown): boolean {
  const x = stored(a);
  const y = stored(b);
  if (x === null || y === null) return false;
  return typeof x !== typeof y || x !== y;
}

/** SQLite's numeric value of text in arithmetic: its longest numeric prefix, else 0. */
function textToNumber(text: string): number {
  const match = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?/.exec(text);
  return match ? Number(match[0]) : 0;
}

function operand(value: StoredValue): number | null {
  if (value === null) return null;
  return typeof value === "number" ? value : textToNumber(value);
}

/** SQL `value * factor` (NULL stays NULL, text uses its numeric prefix). */
export function sqlMultiply(value: unknown, factor: number): number | null {
  const v = operand(stored(value));
  return v === null ? null : v * factor;
}

/** SQL `value / factor` (NULL stays NULL, division by zero is NULL). */
export function sqlDivide(value: unknown, factor: number): number | null {
  const v = operand(stored(value));
  return v === null || factor === 0 ? null : v / factor;
}

/** SQL `value > 0`: NULL is false, text is always greater than a number. */
export function sqlGreaterThanZero(value: unknown): boolean {
  const v = stored(value);
  if (v === null) return false;
  return typeof v === "string" ? true : v > 0;
}

/** SQL `IFNULL(value, 0) = 0` (`''` is not 0). */
export function isNullOrZero(value: unknown): boolean {
  const v = stored(value);
  return v === null || v === 0;
}

/** SQL `IFNULL(value, '') = ''`. */
export function isNullOrEmpty(value: unknown): boolean {
  const v = stored(value);
  return v === null || v === "";
}
