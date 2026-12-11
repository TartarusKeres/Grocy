import "server-only";

import type { Model } from "mongoose";

import type {
  InsteadOfViewName,
  TableName,
  TableRequiredColumns,
  TableRow,
  ViewName,
  ViewRow,
} from "./legacy-schema";
import type { FindOptions, RowFilter } from "./query";

/**
 * Data-access contracts (frozen after GATE-1, ADR-002 and ADR-004). Implemented by P1-04
 * (`@/server/db/repository`), models by P1-05/P1-06.
 *
 * Rows always use the legacy shape: `id` (never `_id`), snake_case columns in legacy order,
 * booleans as 0/1, dates as local-time strings, `""` returned as `null`.
 */

/** A row as stored in MongoDB: the legacy `id` becomes `_id` (data-model.md). */
export type TableDocument<T extends TableName> = Omit<TableRow<T>, "id"> & { _id: number };

/** The Mongoose model of a legacy table (`src/server/db/models/<table>.ts`). */
export type LegacyModel<T extends TableName> = Model<TableDocument<T>>;

/** The model registry shape (`src/server/db/models/index.ts`). */
export type ModelRegistry = { readonly [T in TableName]: LegacyModel<T> };

/**
 * Values for an insert: `NOT NULL` columns without a `DEFAULT` are required, everything else is
 * optional and gets its SQLite default. `id` may be given explicitly (like SQLite); otherwise it
 * is allocated from `_counters` and never reused.
 */
export type InsertValues<T extends TableName> = Pick<
  TableRow<T>,
  TableRequiredColumns[T] & keyof TableRow<T>
> &
  Partial<Omit<TableRow<T>, TableRequiredColumns[T]>>;

/** Column changes for an update. `id` cannot change. */
export type UpdateValues<Row> = Partial<Omit<Row, "id">>;

/**
 * What a write can target: a table, or a view with INSTEAD OF triggers (only `stock_next_use`;
 * writing it runs only its INSTEAD OF hooks, see reference/db-triggers.md).
 */
export type WriteTarget = TableName | InsteadOfViewName;

/** The row shape of a write target. */
export type TargetRow<T extends WriteTarget> = T extends TableName
  ? TableRow<T>
  : T extends ViewName
    ? ViewRow<T>
    : never;

/**
 * The single write path (ADR-002). Every write runs the hooks of the target with SQLite trigger
 * semantics (ADR-004):
 * - per row (`FOR EACH ROW`), also for multi-row updates and deletes;
 * - BEFORE hooks, then the write, then AFTER hooks; INSTEAD OF hooks replace the write;
 * - hooks of one table/timing/event run in registry order (`@/server/hooks`), `when` first;
 * - non-recursive: a hook never re-fires itself while it is on the stack, others do fire;
 * - a hook's `ConstraintError` aborts the statement and rolls back the transaction;
 * - every committed write bumps the DB-changed time.
 *
 * All methods join the active transaction (`withTransaction`, P1-04) and see its writes.
 */
export interface Repository {
  /** Rows matching `filter` (all rows when omitted). Default order: `id` ascending. */
  find<T extends TableName>(
    table: T,
    filter?: RowFilter<TableRow<T>>,
    options?: FindOptions<TableRow<T>>,
  ): Promise<TableRow<T>[]>;

  /** The first row matching `filter` in `options.sort` order (default `id` ascending), or null. */
  findOne<T extends TableName>(
    table: T,
    filter: RowFilter<TableRow<T>>,
    options?: Pick<FindOptions<TableRow<T>>, "sort">,
  ): Promise<TableRow<T> | null>;

  /** The row with this `id`, or null. */
  findById<T extends TableName>(table: T, id: number): Promise<TableRow<T> | null>;

  /** Number of rows matching `filter`. */
  count<T extends TableName>(table: T, filter?: RowFilter<TableRow<T>>): Promise<number>;

  /**
   * SQL `INSERT`: applies the column defaults, runs BEFORE hooks, inserts, runs AFTER hooks.
   * Resolves to the new row's `id` (legacy `lastInsertId`); `null` for an INSTEAD OF view.
   */
  insert<T extends WriteTarget>(
    target: T,
    values: T extends TableName ? InsertValues<T> : Partial<TargetRow<T>>,
  ): Promise<T extends TableName ? number : null>;

  /**
   * SQL `INSERT OR REPLACE`: rows conflicting on the primary key or any `UNIQUE` constraint are
   * removed **without** firing DELETE hooks, then the row is inserted with INSERT hooks.
   * Resolves to the inserted row's `id`.
   */
  insertOrReplace<T extends TableName>(table: T, values: InsertValues<T>): Promise<number>;

  /**
   * SQL `UPDATE … WHERE`: for each matching row, runs BEFORE hooks, writes, runs AFTER hooks.
   * `changes` may be a function of the current row, for `SET x = x * factor`-style statements.
   * Resolves to the number of updated rows.
   */
  update<T extends WriteTarget>(
    target: T,
    filter: RowFilter<TargetRow<T>>,
    changes: UpdateValues<TargetRow<T>> | ((row: TargetRow<T>) => UpdateValues<TargetRow<T>>),
  ): Promise<number>;

  /**
   * SQL `DELETE … WHERE`: for each matching row, runs BEFORE hooks, deletes, runs AFTER hooks.
   * Resolves to the number of deleted rows.
   */
  delete<T extends WriteTarget>(target: T, filter: RowFilter<TargetRow<T>>): Promise<number>;
}
