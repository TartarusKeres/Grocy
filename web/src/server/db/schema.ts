// Owner WP: P1-04
import "server-only";

import mongoose, { Schema, type SchemaDefinition, type SchemaOptions } from "mongoose";

import { clock as processClock } from "@/server/clock";
import { tryGetRequestContext, type TableDocument, type TableName } from "@/server/contracts";

import { documentToRow, parseDefaultSql, tableColumns } from "./columns";
import { UNIQUE_CONSTRAINTS } from "./unique-constraints";

/**
 * The base schema of every legacy-table model (ADR-002, data-model.md), for P1-05/P1-06:
 *
 *     export const products: LegacyModel<"products"> = legacyModel("products", { name: String, … });
 *
 * - `_id: Number` (the legacy integer id, allocated by the repository from `_counters`);
 * - collection name = table name, no `__v`, no `id` virtual;
 * - `toJSON` / `toObject`: the legacy row (`id` first, legacy column order, `''` → `null`);
 * - defaults from `TABLE_SCHEMA` for columns whose definition has none, `datetime('now',
 *   'localtime')` (e.g. `row_created_timestamp`) from the request clock;
 * - `required` (NOT NULL) accepts `''` for strings, like SQLite.
 *
 * The repository writes through the native driver with SQLite semantics and only runs the model
 * validators (CHECK constraints) on each written row; keep validator messages equal to the SQLite
 * text (`CHECK constraint failed: active IN (0, 1)`).
 */

// SQLite NOT NULL accepts '' (Mongoose's default `required` rejects empty strings).
mongoose.Schema.Types.String.checkRequired((v: unknown) => v !== null && v !== undefined);

function requestClock() {
  return tryGetRequestContext()?.clock ?? processClock;
}

/** Adds the `TABLE_SCHEMA` default to every path of `definition` that declares none. */
function withLegacyDefaults(table: TableName, definition: SchemaDefinition): SchemaDefinition {
  const out: Record<string, unknown> = { ...definition };
  for (const col of tableColumns(table).list) {
    if (col.primaryKey || !(col.name in out)) continue;
    const parsed = parseDefaultSql(col.defaultSql);
    if (parsed.kind === "none") continue;
    const path = out[col.name];
    const spec: Record<string, unknown> =
      typeof path === "object" && path !== null && !Array.isArray(path) && "type" in path
        ? { ...(path as Record<string, unknown>) }
        : { type: path };
    if ("default" in spec) continue;
    spec.default =
      parsed.kind === "now" ? () => requestClock().nowLocalString() : () => parsed.value;
    out[col.name] = spec;
  }
  return out as SchemaDefinition;
}

/** The legacy base schema of `table`. `definition` lists the columns except `id`. */
export function legacySchema<T extends TableName>(
  table: T,
  definition: SchemaDefinition,
  options: SchemaOptions = {},
): Schema<TableDocument<T>> {
  const toRow = (_doc: unknown, ret: Record<string, unknown>) =>
    documentToRow(table, ret, { emptyAsNull: true });
  const schema = new Schema(
    { _id: { type: Number, required: true }, ...withLegacyDefaults(table, definition) },
    {
      collection: table,
      versionKey: false,
      id: false,
      autoIndex: false,
      autoCreate: false,
      toJSON: { transform: toRow as never },
      toObject: { transform: toRow as never },
      ...options,
    },
  );
  return schema as unknown as Schema<TableDocument<T>>;
}

/**
 * Registers the model of `table` on the default connection (idempotent across Next.js HMR).
 * Use `modelFor(ctx.database, table)` to query a request's database.
 */
export function legacyModel<T extends TableName>(
  table: T,
  schemaOrDefinition: Schema<TableDocument<T>> | SchemaDefinition,
): mongoose.Model<TableDocument<T>> {
  const existing = mongoose.models[table] as mongoose.Model<TableDocument<T>> | undefined;
  if (existing) return existing;
  const schema =
    schemaOrDefinition instanceof Schema
      ? (schemaOrDefinition as Schema<TableDocument<T>>)
      : legacySchema(table, schemaOrDefinition);
  return mongoose.model<TableDocument<T>>(table, schema, table);
}

/**
 * A `CHECK(column IN (…))` column as a Mongoose path: `Number` with an `enum` validator whose
 * message is the SQLite text (`CHECK constraint failed: active IN (0, 1)`). Added by P1-05.
 */
export function checkIn(
  column: string,
  values: readonly number[],
  spec: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    type: Number,
    ...spec,
    enum: {
      values: [...values],
      message: `CHECK constraint failed: ${column} IN (${values.join(", ")})`,
    },
  };
}

/**
 * Declares the unique indexes of `UNIQUE_CONSTRAINTS[table]` on `schema` (named
 * `ux_<table>_<columns>`). They are partial on non-null values, because SQLite UNIQUE ignores rows
 * with a NULL column (`''` is a value). Added by P1-05.
 */
export function addUniqueIndexes(schema: Schema, table: TableName): void {
  for (const columns of UNIQUE_CONSTRAINTS[table]) {
    schema.index(Object.fromEntries(columns.map((c) => [c, 1])), {
      unique: true,
      name: `ux_${table}_${columns.join("_")}`,
      partialFilterExpression: {
        $and: columns.map((c) => ({ [c]: { $type: ["string", "number"] } })),
      },
    });
  }
}
