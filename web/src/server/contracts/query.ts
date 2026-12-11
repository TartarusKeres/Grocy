import "server-only";

/**
 * Query contracts (frozen after GATE-1).
 *
 * Two shapes exist on purpose:
 * - {@link QueryAst}: the legacy generic API syntax (`query[]=`, `order`, `limit`, `offset`) as
 *   parsed by P1-07 from `/api/objects/*` and similar endpoints. Values stay strings, exactly as the
 *   client sent them; comparison semantics follow SQLite (P1-07 documents them).
 * - {@link RowFilter}: a typed, programmatic filter for services, hooks and read models.
 */

/** A scalar as stored in legacy SQLite and returned by the API. */
export type SqlValue = string | number | null;

/**
 * Operators matched by `BaseApiController::PATTERN_OPERATOR` (`!?((>=)|(<=)|=|~|<|>|(§))`).
 * Legacy applies only `=`, `!=`, `~`, `!~`, `<`, `>`, `>=`, `<=` and `§`; the other negated forms
 * match the pattern but are silently ignored by the legacy `switch` (P1-07 reproduces that).
 */
export type QueryOperator =
  "=" | "!=" | "~" | "!~" | "<" | "!<" | ">" | "!>" | ">=" | "!>=" | "<=" | "!<=" | "§" | "!§";

/** One `query[]=<field><op><value>` condition. Conditions are ANDed. */
export interface QueryCondition {
  readonly field: string;
  readonly operator: QueryOperator;
  /** The raw value as matched by `PATTERN_VALUE`. */
  readonly value: string;
  /**
   * True when the value is `null` (case-insensitive): legacy then adds `OR <field> IS NULL`
   * (for `=` and `!=` only).
   */
  readonly orNull: boolean;
}

/** `order=<field>` or `order=<field>:asc|desc`. */
export interface QueryOrder {
  readonly field: string;
  /** `undefined` = no direction given (SQL default, ascending). */
  readonly direction: "asc" | "desc" | undefined;
}

/** A parsed legacy generic query (port of `BaseApiController::QueryData`/`FilterData`). */
export interface QueryAst {
  readonly conditions: readonly QueryCondition[];
  readonly order?: QueryOrder;
  /** Legacy: `limit` given without `offset` → offset 0; `offset` without `limit` → limit -1 (all). */
  readonly limit?: number;
  readonly offset?: number;
}

/** Comparison operators of a {@link RowFilter} field. */
export interface FieldOperators<V> {
  readonly $eq?: V;
  readonly $ne?: V;
  readonly $gt?: V;
  readonly $gte?: V;
  readonly $lt?: V;
  readonly $lte?: V;
  readonly $in?: readonly V[];
  readonly $nin?: readonly V[];
}

/**
 * Typed filter over the legacy columns of a row (`id`, not `_id`). Fields are ANDed.
 *
 * Semantics are **MongoDB's**, not SQL's: `{ x: null }` matches null, and `{ x: { $ne: 5 } }`
 * also matches null. When porting SQL `x != 5`, write `{ x: { $nin: [5, null] } }`.
 */
export type RowFilter<Row> = {
  readonly [K in keyof Row]?: Row[K] | FieldOperators<Row[K]>;
} & {
  readonly $and?: readonly RowFilter<Row>[];
  readonly $or?: readonly RowFilter<Row>[];
};

/** Sort keys in priority order. NULLs sort first on `asc`, like SQLite. */
export type SortSpec<Row> = readonly (readonly [
  field: keyof Row & string,
  direction: "asc" | "desc",
])[];

/** Options for repository and read-model reads. */
export interface FindOptions<Row> {
  /** Default: `id` ascending (SQLite rowid order, ADR-003). */
  readonly sort?: SortSpec<Row>;
  readonly limit?: number;
  readonly skip?: number;
}
