// Owner WP: P1-07
import "server-only";

import type { SqlValue } from "@/server/contracts";

import {
  affinityForField,
  coerceParam,
  likeToRegexSource,
  type Affinity,
} from "./sqlite-semantics";
import type { Condition, MongoQuery, ObjectsQuery, SchemaInfo } from "./types";
import { compileRegexp, validateQuery } from "./validate";

type Filter = Record<string, unknown>;

/** Regex test of the cell as text (numbers are cast, like SQLite); null input never matches. */
function exprMatch(field: string, source: string): Filter {
  return {
    $expr: { $regexMatch: { input: { $toString: `$${field}` }, regex: source, options: "s" } },
  };
}

function textMatch(field: string, source: string, affinity: Affinity): Filter {
  return affinity === "text"
    ? { [field]: { $regex: source, $options: "s" } }
    : exprMatch(field, source);
}

function compare(field: string, op: "lt" | "lte" | "gt" | "gte", p: number | string): Filter {
  const mongoOp = { lt: "$lt", lte: "$lte", gt: "$gt", gte: "$gte" }[op];
  const base = { [field]: { [mongoOp]: p } };
  // BSON range operators only match values of the same type; SQLite orders numbers < text.
  // Numbers are below every text, so text cells are above a numeric parameter and numbers
  // below a text parameter (empty strings in numeric columns are common: ADR null → '').
  if (typeof p === "number" && (op === "gt" || op === "gte")) {
    return { $or: [base, { [field]: { $type: "string" } }] };
  }
  if (typeof p === "string" && (op === "lt" || op === "lte")) {
    return { $or: [base, { [field]: { $type: "number" } }] };
  }
  return base;
}

function condition(c: Condition, affinity: Affinity): Filter {
  const f = c.field;
  if (c.op === "in") {
    const vals = c.value
      .filter((v): v is Exclude<SqlValue, null> => v !== null)
      .map((v) => coerceParam(v, affinity));
    return { [f]: { $in: vals } };
  }
  const param = c.value;
  if (param === null) {
    if (c.op === "eq") return { [f]: null };
    if (c.op === "ne") return { [f]: { $ne: null } };
    return { $expr: false };
  }
  if (c.op === "like") return textMatch(f, likeToRegexSource(String(param)), affinity);
  if (c.op === "not_like") {
    const src = likeToRegexSource(String(param));
    return {
      $and: [{ [f]: { $ne: null } }, { $nor: [textMatch(f, src, affinity)] }],
    };
  }
  if (c.op === "regexp") {
    const re = compileRegexp(String(param));
    const m = textMatch(f, String(param), affinity);
    // Legacy REGEXP also runs for NULL cells (as ''), so a pattern matching '' matches them.
    return re.test("") ? { $or: [m, { [f]: null }] } : m;
  }
  const p = coerceParam(param, affinity);
  const orNull = "orNull" in c && c.orNull === true;
  let out: Filter;
  switch (c.op) {
    case "eq":
      out = { [f]: p };
      break;
    case "ne":
      out = { [f]: { $nin: [p, null] } };
      break;
    default:
      out = compare(f, c.op, p);
  }
  return orNull ? { $or: [out, { [f]: null }] } : out;
}

/**
 * Builds the MongoDB find arguments. Field names stay legacy (`id`); the repository maps `id` → `_id`.
 *
 * Differences from {@link applyInMemory}: none for NULL/text/number cells; `LIKE`/`REGEXP` on
 * a numeric column cast the number with `$toString` (floats may print differently than SQLite);
 * the regex dialect is PCRE instead of Oniguruma; the sort has no tie-breaker (add `id` asc).
 */
export function toMongo(query: ObjectsQuery, schema?: SchemaInfo): MongoQuery {
  validateQuery(query, schema);
  const parts = (query.conditions ?? []).map((c) =>
    condition(c, affinityForField(schema, c.field)),
  );
  const limit = query.limit === undefined || query.limit < 0 ? undefined : query.limit;
  const skip = Math.max(query.offset ?? 0, 0);
  // Mongo treats `limit(0)` as "no limit"; SQL `LIMIT 0` returns nothing.
  if (limit === 0) parts.push({ $expr: false });
  return {
    filter: parts.length === 0 ? {} : { $and: parts },
    sort: (query.order ?? []).map((o) => [o.field, o.direction === "desc" ? -1 : 1] as const),
    ...(limit !== undefined && limit > 0 ? { limit } : {}),
    ...(skip > 0 ? { skip } : {}),
  };
}
