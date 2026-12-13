// Owner WP: P1-04
import "server-only";

import type { Filter, Sort } from "mongodb";

import { ValidationError, type TableName } from "@/server/contracts";

import { applyAffinity, tableColumns, type Affinity, type StoredDocument } from "./columns";

/**
 * `RowFilter` / `SortSpec` (P1-02 contracts, MongoDB semantics) → MongoDB queries on a table
 * collection: `id` becomes `_id`, and compared values get the column's affinity, like SQLite
 * applies a column's affinity to a bound parameter (`product_id = '5'` matches 5).
 */

const OPERATORS = new Set(["$eq", "$ne", "$gt", "$gte", "$lt", "$lte", "$in", "$nin"]);

function isOperatorObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length > 0 &&
    Object.keys(value).every((k) => k.startsWith("$"))
  );
}

function coerce(value: unknown, affinity: Affinity): unknown {
  return value === null ? null : applyAffinity(value, affinity);
}

function fieldCondition(value: unknown, affinity: Affinity): unknown {
  if (!isOperatorObject(value)) {
    return coerce(value, affinity);
  }
  const out: Record<string, unknown> = {};
  for (const [op, operand] of Object.entries(value)) {
    if (!OPERATORS.has(op)) {
      throw new ValidationError(`Unsupported filter operator: ${op}`);
    }
    if (operand === undefined) continue;
    out[op] =
      op === "$in" || op === "$nin"
        ? (operand as readonly unknown[]).map((v) => coerce(v, affinity))
        : coerce(operand, affinity);
  }
  return out;
}

/** A `RowFilter` on `table` → a MongoDB filter. Unknown columns are rejected like SQLite does. */
export function toMongoFilter(
  table: TableName,
  filter: Readonly<Record<string, unknown>> | undefined,
): Filter<StoredDocument> {
  const out: Record<string, unknown> = {};
  if (!filter) return out as Filter<StoredDocument>;
  const cols = tableColumns(table);
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined) continue;
    if (key === "$and" || key === "$or") {
      out[key] = (value as readonly Record<string, unknown>[]).map((f) => toMongoFilter(table, f));
      continue;
    }
    const col = cols.byName.get(key);
    if (!col) {
      throw new ValidationError(`no such column: ${key}`);
    }
    out[col.primaryKey ? "_id" : key] = fieldCondition(value, col.affinity);
  }
  return out as Filter<StoredDocument>;
}

/**
 * A `SortSpec` → a MongoDB sort. `id` ascending is always the last key (SQLite returns equal rows
 * in rowid order), and the default. NULL sorts first ascending and numbers before text, in both
 * SQLite and MongoDB.
 */
export function toMongoSort(
  table: TableName,
  sort: readonly (readonly [string, "asc" | "desc"])[] | undefined,
): Sort {
  const cols = tableColumns(table);
  const out: [string, 1 | -1][] = [];
  for (const [field, direction] of sort ?? []) {
    const col = cols.byName.get(field);
    if (!col) {
      throw new ValidationError(`no such column: ${field}`);
    }
    out.push([col.primaryKey ? "_id" : field, direction === "desc" ? -1 : 1]);
  }
  if (!out.some(([f]) => f === "_id")) {
    out.push(["_id", 1]);
  }
  return out;
}
