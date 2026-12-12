// Owner WP: P1-07
import "server-only";

import {
  TABLE_SCHEMA,
  VIEW_SCHEMA,
  type SqlValue,
  type TableName,
  type ViewName,
} from "@/server/contracts";

import type { SchemaInfo } from "./types";

/**
 * SQLite comparison rules mimicked by both executors.
 *
 * - Storage-class order: NULL < numbers < text. Text compares as UTF-8 bytes (BINARY collation).
 * - Column affinity decides how the bound parameter is converted (legacy binds every value as a
 *   string): numeric columns convert a numeric-looking value to a number; TEXT columns keep it
 *   text. A non-numeric string compared with a numeric column therefore stays text and sorts
 *   after every number (`qty < abc` is true for any number).
 * - Columns without a declared type (computed view columns) are treated as numeric (lenient:
 *   the strict SQLite behaviour would make `amount > 5` false for all rows). Documented deviation.
 * - `LIKE` is case-insensitive for ASCII only; `%` and `_` are wildcards; no escape character.
 */

export type Affinity = "text" | "numeric";

/** SQLite type-affinity rule 2 (text), everything else numeric/unknown → numeric. */
export function affinityOf(declaredType: string | undefined): Affinity {
  const t = (declaredType ?? "").toUpperCase();
  if (t.includes("INT")) return "numeric";
  if (t.includes("CHAR") || t.includes("CLOB") || t.includes("TEXT")) return "text";
  return "numeric";
}

export function schemaInfoForTable(table: TableName): SchemaInfo {
  return { columns: Object.fromEntries(TABLE_SCHEMA[table].map((c) => [c.name, c.type])) };
}

export function schemaInfoForView(view: ViewName): SchemaInfo {
  return { columns: Object.fromEntries(VIEW_SCHEMA[view].map((c) => [c.name, c.type])) };
}

export function affinityForField(schema: SchemaInfo | undefined, field: string): Affinity {
  return affinityOf(schema?.columns[field]);
}

const NUMERIC_TEXT = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/;

/** The parameter as SQLite compares it against a column of the given affinity. */
export function coerceParam(value: Exclude<SqlValue, null>, affinity: Affinity): number | string {
  if (typeof value === "number") return affinity === "text" ? String(value) : value;
  if (affinity === "numeric" && NUMERIC_TEXT.test(value)) return Number(value);
  return value;
}

function compareCodePoints(a: string, b: string): number {
  // UTF-8 byte order equals code point order (JS `<` compares UTF-16 units, which differs for astral chars).
  const ia = a[Symbol.iterator]();
  const ib = b[Symbol.iterator]();
  for (;;) {
    const x = ia.next();
    const y = ib.next();
    if (x.done || y.done) return x.done === y.done ? 0 : x.done ? -1 : 1;
    const d = x.value.codePointAt(0)! - y.value.codePointAt(0)!;
    if (d !== 0) return d;
  }
}

/** Three-way comparison of two non-null values by SQLite storage class. */
export function compareValues(a: number | string, b: number | string): number {
  if (typeof a === "number") return typeof b === "number" ? a - b : -1;
  return typeof b === "number" ? 1 : compareCodePoints(a, b);
}

/** Order with NULLs first (ascending). */
export function compareNullable(a: SqlValue | undefined, b: SqlValue | undefined): number {
  const an = a === null || a === undefined;
  const bn = b === null || b === undefined;
  if (an || bn) return an === bn ? 0 : an ? -1 : 1;
  return compareValues(a, b);
}

function escapeRegex(ch: string): string {
  return /[\\^$.*+?()[\]{}|/-]/.test(ch) ? `\\${ch}` : ch;
}

/**
 * Translates a SQL LIKE pattern to a regex source that works in JS (`s` flag) and PCRE (`s` option):
 * whole-string match, ASCII case-insensitive, non-ASCII exact.
 */
export function likeToRegexSource(pattern: string): string {
  let out = "^";
  for (const ch of pattern) {
    if (ch === "%") out += "[\\s\\S]*";
    else if (ch === "_") out += "[\\s\\S]";
    else if (/[a-z]/i.test(ch)) out += `[${ch.toLowerCase()}${ch.toUpperCase()}]`;
    else out += escapeRegex(ch);
  }
  return `${out}(?![\\s\\S])`;
}
