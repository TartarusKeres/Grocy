// Owner WP: P1-07
import "server-only";

import type { SqlValue } from "@/server/contracts";

import {
  affinityForField,
  coerceParam,
  compareNullable,
  compareValues,
  likeToRegexSource,
  type Affinity,
} from "./sqlite-semantics";
import type { Condition, ObjectsQuery, SchemaInfo } from "./types";
import { compileRegexp, validateQuery } from "./validate";

type Row = Record<string, unknown>;

function cell(row: Row, field: string): Exclude<SqlValue, null> | null {
  const v = row[field];
  if (v === null || v === undefined) return null;
  if (typeof v === "number" || typeof v === "string") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  return String(v);
}

function compile(c: Condition, affinity: Affinity): (row: Row) => boolean {
  const field = c.field;
  if (c.op === "in") {
    const wanted = c.value
      .filter((v): v is Exclude<SqlValue, null> => v !== null)
      .map((v) => coerceParam(v, affinity));
    return (row) => {
      const v = cell(row, field);
      return v !== null && wanted.some((w) => compareValues(v, w) === 0);
    };
  }
  const param = c.value;
  const orNull = "orNull" in c && c.orNull === true;
  if (param === null) {
    if (c.op === "eq") return (row) => cell(row, field) === null;
    if (c.op === "ne") return (row) => cell(row, field) !== null;
    return () => false; // SQL: comparison with NULL is never true
  }
  if (c.op === "like" || c.op === "not_like") {
    const re = new RegExp(likeToRegexSource(String(param)), "s");
    const negate = c.op === "not_like";
    return (row) => {
      const v = cell(row, field);
      return v !== null && re.test(String(v)) !== negate;
    };
  }
  if (c.op === "regexp") {
    const re = compileRegexp(String(param));
    // The legacy REGEXP is a user function, called even for NULL (mb_ereg(pattern, null) → '').
    return (row) => re.test(String(cell(row, field) ?? ""));
  }
  const p = coerceParam(param, affinity);
  const test = {
    eq: (d: number) => d === 0,
    ne: (d: number) => d !== 0,
    lt: (d: number) => d < 0,
    lte: (d: number) => d <= 0,
    gt: (d: number) => d > 0,
    gte: (d: number) => d >= 0,
  }[c.op];
  return (row) => {
    const v = cell(row, field);
    if (v === null) return orNull; // `OR field IS NULL`
    return test(compareValues(v, p));
  };
}

/**
 * Applies the query to rows in memory (computed read models). Same results as {@link toMongo}
 * on the same data; additionally exact for text stored in numeric columns (e.g. `''`).
 * Returns a new array; rows are not copied.
 */
export function applyInMemory<R extends object>(
  rows: readonly R[],
  query: ObjectsQuery,
  schema?: SchemaInfo,
): R[] {
  validateQuery(query, schema);
  const tests = (query.conditions ?? []).map((c) => compile(c, affinityForField(schema, c.field)));
  let out = rows.filter((r) => tests.every((t) => t(r as Row)));

  const order = query.order ?? [];
  if (order.length > 0) {
    out = out
      .map((row, i) => ({ row, i }))
      .sort((a, b) => {
        for (const o of order) {
          const d = compareNullable(cell(a.row as Row, o.field), cell(b.row as Row, o.field));
          if (d !== 0) return o.direction === "desc" ? -d : d;
        }
        return a.i - b.i;
      })
      .map((x) => x.row);
  }

  const offset = Math.max(query.offset ?? 0, 0);
  const limit = query.limit === undefined || query.limit < 0 ? undefined : query.limit;
  if (offset > 0 || limit !== undefined) {
    out = out.slice(offset, limit === undefined ? undefined : offset + limit);
  }
  return out;
}
