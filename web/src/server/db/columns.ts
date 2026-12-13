// Owner WP: P1-04
import "server-only";

import {
  TABLE_SCHEMA,
  ValidationError,
  type Clock,
  type ColumnSchema,
  type SqlValue,
  type TableName,
} from "@/server/contracts";

/**
 * SQLite value semantics for the MongoDB data layer (ADR-002, data-model.md): column affinity,
 * `DEFAULT` clauses and the legacy row shape.
 */

/** SQLite type affinity (https://www.sqlite.org/datatype3.html, section 3.1). */
export type Affinity = "INTEGER" | "TEXT" | "BLOB" | "REAL" | "NUMERIC";

/** The affinity of a declared column type, by the SQLite rules in their order. */
export function affinityOf(declaredType: string): Affinity {
  const t = declaredType.toUpperCase();
  if (t.includes("INT")) return "INTEGER";
  if (t.includes("CHAR") || t.includes("CLOB") || t.includes("TEXT")) return "TEXT";
  if (t.includes("BLOB") || t === "") return "BLOB";
  if (t.includes("REAL") || t.includes("FLOA") || t.includes("DOUB")) return "REAL";
  return "NUMERIC";
}

// A well-formed SQLite numeric literal (no hex), surrounding spaces allowed.
const NUMERIC_TEXT = /^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?\s*$/;

/** True when SQLite would convert this text to a number under NUMERIC/INTEGER/REAL affinity. */
export function isNumericText(value: string): boolean {
  return NUMERIC_TEXT.test(value) && Number.isFinite(Number(value));
}

/** SQLite's text rendering of a number (REAL with 15 significant digits, `%!.15g`). */
export function numberToText(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toPrecision(15)));
}

/**
 * Converts a value the way SQLite stores it in a column of `affinity`: booleans become 0/1 (PDO
 * binds them as integers), numeric text becomes a number in numeric columns, numbers become text
 * in TEXT columns. `''` is never converted (it is not a numeric literal) and stays `''`.
 */
export function applyAffinity(value: unknown, affinity: Affinity): unknown {
  if (value === undefined || value === null) return null;
  const v = typeof value === "boolean" ? (value ? 1 : 0) : value;
  switch (affinity) {
    case "TEXT":
      return typeof v === "number" ? numberToText(v) : v;
    case "INTEGER":
    case "REAL":
    case "NUMERIC":
      return typeof v === "string" && isNumericText(v) ? Number(v) : v;
    case "BLOB":
      return v;
  }
}

/** Column metadata of a table, by name, in legacy order. */
export interface TableColumns {
  readonly table: TableName;
  readonly list: readonly ColumnSchema[];
  readonly byName: ReadonlyMap<string, ColumnSchema & { readonly affinity: Affinity }>;
}

const columnCache = new Map<TableName, TableColumns>();

/** The legacy columns of `table` (from `TABLE_SCHEMA`). */
export function tableColumns(table: TableName): TableColumns {
  let cols = columnCache.get(table);
  if (!cols) {
    const list = TABLE_SCHEMA[table];
    cols = {
      table,
      list,
      byName: new Map(list.map((c) => [c.name, { ...c, affinity: affinityOf(c.type) }])),
    };
    columnCache.set(table, cols);
  }
  return cols;
}

/** A parsed SQLite `DEFAULT` clause. */
export type ColumnDefault =
  | { readonly kind: "none" }
  | { readonly kind: "value"; readonly value: SqlValue }
  | { readonly kind: "now" };

/**
 * Parses a `DEFAULT` clause from `TABLE_SCHEMA` (`defaultSql`). Supported: numeric and quoted
 * string literals, `NULL` and `datetime('now', 'localtime')` (all forms the legacy schema uses).
 */
export function parseDefaultSql(defaultSql: string | null): ColumnDefault {
  if (defaultSql === null) return { kind: "none" };
  let sql = defaultSql.trim();
  while (sql.startsWith("(") && sql.endsWith(")")) sql = sql.slice(1, -1).trim();
  if (/^datetime\(\s*'now'\s*,\s*'localtime'\s*\)$/i.test(sql)) return { kind: "now" };
  if (/^null$/i.test(sql)) return { kind: "value", value: null };
  if (/^'(?:[^']|'')*'$/.test(sql)) {
    return { kind: "value", value: sql.slice(1, -1).replaceAll("''", "'") };
  }
  if (isNumericText(sql)) return { kind: "value", value: Number(sql) };
  throw new Error(`Unsupported column default: ${defaultSql}`);
}

/** The value of a column's default at `clock` time (`undefined` when it has no default). */
export function defaultValue(column: ColumnSchema, clock: Clock): SqlValue | undefined {
  const parsed = parseDefaultSql(column.defaultSql);
  switch (parsed.kind) {
    case "none":
      return undefined;
    case "now":
      return clock.nowLocalString();
    case "value":
      return parsed.value;
  }
}

/** A row in the legacy shape with raw stored values (`''` kept). */
export type RawRow = Record<string, unknown>;

/** A stored MongoDB document: `_id` plus the legacy columns. */
export interface StoredDocument {
  _id: number;
  [column: string]: unknown;
}

/**
 * Checks that every key of `values` is a column of `table` and converts the values by column
 * affinity. `verb` selects the SQLite error text for unknown columns.
 */
export function coerceValues(
  table: TableName,
  values: Readonly<Record<string, unknown>>,
  verb: "insert" | "update",
): RawRow {
  const cols = tableColumns(table);
  const out: RawRow = {};
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined) continue;
    const col = cols.byName.get(name);
    if (!col) {
      throw new ValidationError(
        verb === "insert"
          ? `table ${table} has no column named ${name}`
          : `no such column: ${name}`,
      );
    }
    out[name] = applyAffinity(value, col.affinity);
  }
  return out;
}

/**
 * The full NEW row of an INSERT: given values (already coerced) plus the defaults of omitted
 * columns, in legacy column order. An omitted column without default is NULL; an explicit NULL
 * stays NULL (SQLite applies defaults only to omitted columns). `id` stays `undefined` unless given.
 */
export function rowWithDefaults(table: TableName, values: RawRow, clock: Clock): RawRow {
  const row: RawRow = {};
  for (const col of tableColumns(table).list) {
    if (col.name in values) {
      row[col.name] = values[col.name];
    } else if (col.primaryKey) {
      row[col.name] = undefined;
    } else {
      row[col.name] = defaultValue(col, clock) ?? null;
    }
  }
  return row;
}

/** A stored document → the legacy row (`_id` → `id` first, legacy column order). */
export function documentToRow(
  table: TableName,
  doc: Readonly<Record<string, unknown>>,
  options: { readonly emptyAsNull: boolean },
): RawRow {
  const row: RawRow = {};
  for (const col of tableColumns(table).list) {
    const value = col.primaryKey ? doc._id : doc[col.name];
    row[col.name] =
      value === undefined || (options.emptyAsNull && value === "") ? null : value;
  }
  return row;
}

/** A legacy row → the document to store (`id` → `_id`, legacy column order). */
export function rowToDocument(table: TableName, row: RawRow, id: number): StoredDocument {
  const doc: StoredDocument = { _id: id };
  for (const col of tableColumns(table).list) {
    if (col.primaryKey) continue;
    const value = row[col.name];
    doc[col.name] = value === undefined ? null : value;
  }
  return doc;
}

/** The primary-key column of `table` (always `id` in the legacy schema). */
export function primaryKeyOf(table: TableName): string {
  return tableColumns(table).list.find((c) => c.primaryKey)?.name ?? "id";
}
