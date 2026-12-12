// Owner WP: P1-07
import "server-only";

import { GrocyError } from "@/server/contracts";

import type { ObjectsQuery, SchemaInfo } from "./types";

/** `BaseApiController::PATTERN_FIELD` (two characters minimum, as in legacy). */
const FIELD = /^[A-Za-z_][A-Za-z0-9_]+$/;

/** Shared by both executors. Messages are the legacy ones (`Invalid query`), surfaced as HTTP 500 by the API wrapper. */
export function validateQuery(query: ObjectsQuery, schema?: SchemaInfo): void {
  const fields = [
    ...(query.conditions ?? []).map((c) => c.field),
    ...(query.order ?? []).map((o) => o.field),
  ];
  for (const field of fields) {
    // Legacy would fail in SQLite with "no such column": same status, different text.
    if (!FIELD.test(field) || (schema && !Object.hasOwn(schema.columns, field))) {
      throw new GrocyError("Invalid query");
    }
  }
  for (const o of query.order ?? []) {
    if (o.direction !== undefined && o.direction !== "asc" && o.direction !== "desc") {
      throw new GrocyError(`Invalid sort order ${String(o.direction)}`); // BaseApiController.php:70
    }
  }
  for (const n of [query.limit, query.offset]) {
    if (n !== undefined && !Number.isInteger(n)) throw new GrocyError("Invalid query");
  }
  for (const c of query.conditions ?? []) {
    if (c.op === "in" ? !Array.isArray(c.value) : Array.isArray(c.value)) {
      throw new GrocyError("Invalid query");
    }
  }
}

/** Compiles a `regexp` pattern; invalid patterns are an `Invalid query` (legacy: PHP warning, no match). */
export function compileRegexp(pattern: string): RegExp {
  try {
    return new RegExp(pattern, "u");
  } catch {
    throw new GrocyError("Invalid query");
  }
}
