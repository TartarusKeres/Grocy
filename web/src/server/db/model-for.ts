// Owner WP: P1-04
import "server-only";

import type { LegacyModel, TableName } from "@/server/contracts";

import { getConnection } from "./connection";
import { ensureDatabase } from "./startup";

/**
 * Helpers around the model registry (`./models/index.ts`, P1-05/P1-06). Models are registered on
 * the default connection; {@link modelFor} binds one to a request's database.
 */

/** True for a P1-02 placeholder model (`stubModel`), which throws on any other property access. */
export function isStubModel(model: unknown): boolean {
  return (model as { __stubModel?: unknown } | undefined)?.__stubModel !== undefined;
}

/**
 * The model of `table` bound to `database` (`ctx.database`), for read models and hooks that query
 * with Mongoose. Queries inside `withTransaction` join the transaction automatically
 * (`transactionAsyncLocalStorage`). Prepares the database on first use.
 */
export async function modelFor<T extends TableName>(
  database: string,
  table: T,
): Promise<LegacyModel<T>> {
  await ensureDatabase(database);
  const { models } = await import("./models/index");
  const base = models[table];
  if (isStubModel(base)) {
    return base;
  }
  const connection = (await getConnection()).useDb(database, { useCache: true });
  const existing = connection.models[table] as LegacyModel<T> | undefined;
  return existing ?? (connection.model(table, base.schema, table) as unknown as LegacyModel<T>);
}
