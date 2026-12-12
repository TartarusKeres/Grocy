// Owner WP: P1-07
import "server-only";

import { GrocyError, type QueryAst, type QueryOperator } from "@/server/contracts";

import type { Condition, ObjectsQuery, ScalarOperator } from "./types";

const OPERATORS: Partial<Record<QueryOperator, ScalarOperator>> = {
  "=": "eq",
  "!=": "ne",
  "~": "like",
  "!~": "not_like",
  "<": "lt",
  ">": "gt",
  ">=": "gte",
  "<=": "lte",
  "§": "regexp",
};

/**
 * Converts an already parsed legacy {@link QueryAst} (`BaseApiController::FilterData`/`QueryData`)
 * into an {@link ObjectsQuery}. The `query[]=` string is not parsed here (ADR-011).
 * - `!<`, `!>`, `!>=`, `!<=`, `!§` are dropped, as the legacy `switch` ignores them.
 * - `~`/`!~` wrap the value in `%…%`; `null` values set the `orNull` quirk on `=`/`!=`.
 * - `limit` without `offset` → offset 0; `offset` without `limit` → limit -1.
 */
export function fromLegacyAst(ast: QueryAst): ObjectsQuery {
  const conditions: Condition[] = [];
  for (const c of ast.conditions) {
    const op = OPERATORS[c.operator];
    if (!op) continue;
    if (op === "like" || op === "not_like") {
      conditions.push({ field: c.field, op, value: `%${c.value}%` });
    } else if (op === "eq" || op === "ne") {
      conditions.push({
        field: c.field,
        op,
        value: c.value,
        ...(c.orNull ? { orNull: true } : {}),
      });
    } else {
      conditions.push({ field: c.field, op, value: c.value });
    }
  }
  const hasPaging = ast.limit !== undefined || ast.offset !== undefined;
  return {
    conditions,
    ...(ast.order ? { order: [{ field: ast.order.field, direction: ast.order.direction }] } : {}),
    ...(hasPaging ? { limit: ast.limit ?? -1, offset: ast.offset ?? 0 } : {}),
  };
}

/** Port of the `order` parsing in `QueryData`: `field` or `field:asc|desc` (extra `:` parts are ignored). */
export function parseOrder(order: string): {
  field: string;
  direction: "asc" | "desc" | undefined;
} {
  const parts = order.split(":");
  const dir = parts[1] as "asc" | "desc" | undefined;
  if (parts.length > 1 && dir !== "asc" && dir !== "desc") {
    throw new GrocyError(`Invalid sort order ${dir}`); // BaseApiController.php:70
  }
  return { field: parts[0]!, direction: dir };
}
