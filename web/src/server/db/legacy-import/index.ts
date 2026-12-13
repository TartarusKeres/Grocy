// Owner WP: P1-12
import "server-only";

import type { Db } from "mongodb";

import { TABLE_NAMES, type TableName } from "@/server/contracts";

import { rowToDocument, type RawRow, type StoredDocument } from "../columns";
import { setCounter } from "../counters";

/**
 * Legacy row mapping core: legacy SQLite rows → MongoDB documents (ADR-002, data-model.md).
 * Used by fixture seeding (`web/tests/helpers/seed.ts`). Rows are written with the native driver,
 * bypassing hooks and validation, like a raw SQLite import.
 *
 * Mapping rules:
 * - `id` → `_id`; the other columns in legacy column order (`TABLE_SCHEMA`).
 * - Values keep their SQLite storage class: INTEGER/REAL → number, TEXT → string (also numeric
 *   looking text such as `user_settings.value` `"7"`), NULL → null, `''` stays `''`. No affinity is
 *   applied: the values were already stored by SQLite.
 * - A column missing from the row is stored as `null`.
 * - Counters (`_counters`) are set from `sqlite_sequence`, or else from the largest id.
 */

/** The legacy table `migrations` holds the legacy schema level; it is not a domain table. */
export const NON_DOMAIN_TABLES: readonly string[] = ["migrations", "sqlite_sequence"];

/** True when `name` is a table of the MongoDB data layer. */
export function isLegacyTable(name: string): name is TableName {
  return (TABLE_NAMES as readonly string[]).includes(name);
}

/** A legacy snapshot as `oracle/fixtures/<fx>/dump/<table>.json` stores it (P0-02). */
export interface LegacySnapshot {
  readonly name: string;
  readonly type: "table" | "view";
  readonly columns: readonly string[];
  /** `{column: [row indexes]}` of the cells stored as `''` (shown as `null` in `rows`). */
  readonly empty_strings: Readonly<Record<string, readonly number[]>>;
  readonly rows: readonly Readonly<Record<string, unknown>>[];
}

/**
 * The rows of a snapshot with their stored values: the cells listed in `empty_strings` get `''`
 * back (the snapshot shows them as `null`, like PDO's `NULL_EMPTY_STRING`).
 */
export function storedRows(snapshot: LegacySnapshot): RawRow[] {
  const rows = snapshot.rows.map((row) => ({ ...row }));
  for (const [column, indexes] of Object.entries(snapshot.empty_strings)) {
    for (const index of indexes) {
      const row = rows[index];
      if (!row) throw new Error(`${snapshot.name}: empty_strings index ${index} out of range`);
      row[column] = "";
    }
  }
  return rows;
}

/** One legacy row (stored values) → the MongoDB document. */
export function legacyRowToDocument(table: TableName, row: RawRow): StoredDocument {
  const id = row.id;
  if (typeof id !== "number" || !Number.isInteger(id)) {
    throw new Error(`${table}: row without an integer id: ${JSON.stringify(row)}`);
  }
  return rowToDocument(table, row, id);
}

/** The rows of one table to import. */
export interface LegacyTableData {
  readonly table: TableName;
  /** Stored values (`''` kept), any order. */
  readonly rows: readonly RawRow[];
}

/** Options of {@link importLegacyTables}. */
export interface ImportOptions {
  /** `sqlite_sequence` (table → seq). Tables without an entry get their largest id. */
  readonly sequences?: Readonly<Record<string, number>>;
  /**
   * Delete every document of the imported tables (and of `clearOthers` tables) first. Indexes are
   * kept, so a running server does not need to prepare the database again. Default true.
   */
  readonly clear?: boolean;
  /** Further tables to empty (and whose counter to reset), e.g. every table not in the import. */
  readonly clearOthers?: readonly TableName[];
}

/**
 * Writes legacy rows into `db` with the native driver (no hooks, no validators) and sets the
 * id counters. The database must already be prepared (`ensureDatabase(name)`).
 */
export async function importLegacyTables(
  db: Db,
  tables: readonly LegacyTableData[],
  options: ImportOptions = {},
): Promise<void> {
  const clear = options.clear ?? true;
  if (clear) {
    for (const table of options.clearOthers ?? []) {
      await db.collection(table).deleteMany({});
      await setCounter(db, table, 0);
    }
  }
  for (const { table, rows } of tables) {
    const collection = db.collection<StoredDocument>(table);
    if (clear) await collection.deleteMany({});
    const docs = rows.map((row) => legacyRowToDocument(table, row));
    if (docs.length > 0) await collection.insertMany(docs, { ordered: true });
    const maxId = docs.reduce((max, doc) => Math.max(max, doc._id), 0);
    await setCounter(db, table, Math.max(options.sequences?.[table] ?? 0, maxId));
  }
}
