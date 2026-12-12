// Owner WP: P1-07
import "server-only";

import type { SqlValue } from "@/server/contracts";

/**
 * Typed query accepted by `/api/objects` and read models (ADR-011: no legacy `query[]=` string
 * syntax). Semantics are SQLite's (see `sqlite-semantics.ts`), the legacy engine's reference.
 */

export type ScalarOperator =
  "eq" | "ne" | "lt" | "lte" | "gt" | "gte" | "like" | "not_like" | "regexp";

export interface ScalarCondition {
  readonly field: string;
  readonly op: ScalarOperator;
  /** `null` is only meaningful for `eq` (IS NULL) and `ne` (IS NOT NULL). */
  readonly value: SqlValue;
  /**
   * Legacy quirk (`BaseApiController::FilterData`): value `null` on `=`/`!=` appends
   * `OR field IS NULL` to the comparison against the *string* "null". Set by {@link fromLegacyAst}.
   */
  readonly orNull?: boolean;
}

export interface InCondition {
  readonly field: string;
  readonly op: "in";
  /** NULL members never match (SQL `IN`). */
  readonly value: readonly SqlValue[];
}

export type Condition = ScalarCondition | InCondition;

export interface OrderTerm {
  readonly field: string;
  /** Default `asc`. NULLs sort first on `asc`, last on `desc` (SQLite). */
  readonly direction?: "asc" | "desc";
}

export interface ObjectsQuery {
  /** ANDed. */
  readonly conditions?: readonly Condition[];
  readonly order?: readonly OrderTerm[];
  /** Negative = no limit (SQLite `LIMIT -1`). */
  readonly limit?: number;
  /** Negative is treated as 0 (SQLite). */
  readonly offset?: number;
}

/** Declared SQL column types (`TABLE_SCHEMA`/`VIEW_SCHEMA`), by column name. */
export interface SchemaInfo {
  readonly columns: Readonly<Record<string, string>>;
}

/** MongoDB find arguments produced by {@link toMongo}. Field names are the legacy ones (`id`, not `_id`). */
export interface MongoQuery {
  readonly filter: Record<string, unknown>;
  readonly sort: readonly (readonly [field: string, direction: 1 | -1])[];
  readonly limit?: number;
  readonly skip?: number;
}
