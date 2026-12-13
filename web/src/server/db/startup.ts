// Owner WP: P1-04
import "server-only";

import type { Db } from "mongodb";

import { TABLE_NAMES, type Config } from "@/server/contracts";
import { createLogger } from "@/server/log";

import {
  connectDatabase,
  databaseNameFor,
  getConnection,
  nativeDb,
  readinessCache,
} from "./connection";
import { runMigrations } from "./migrate";
import { MIGRATIONS } from "./migrations";

/**
 * Database startup. Every database is prepared once per process on first use: connect (replica-set
 * check), apply the Mongo-side migrations, then `syncIndexes` of every real model. The repository
 * and `modelFor` call {@link ensureDatabase}; {@link startDatabase} does it eagerly at boot.
 */

const logger = createLogger("db.startup");

/** Connects and prepares `database` (once per process); resolves to the native `Db`. */
export async function ensureDatabase(database: string): Promise<Db> {
  await connectDatabase();
  const cache = readinessCache();
  let ready = cache.get(database);
  if (!ready) {
    ready = prepareDatabase(database);
    cache.set(database, ready);
    ready.catch(() => cache.delete(database));
  }
  await ready;
  return nativeDb(database);
}

async function prepareDatabase(database: string): Promise<void> {
  const db = await nativeDb(database);
  await runMigrations(db, MIGRATIONS);
  await syncModelIndexes(database);
}

/**
 * `syncIndexes()` of every model that is not a P1-02 stub, on `database`: creates the indexes the
 * schemas declare (unique constraints, legacy `CREATE INDEX`) and drops undeclared ones.
 */
export async function syncModelIndexes(database: string): Promise<void> {
  const { models } = await import("./models/index");
  const { isStubModel } = await import("./model-for");
  const connection = (await getConnection()).useDb(database, { useCache: true });
  for (const table of TABLE_NAMES) {
    const base = models[table];
    if (isStubModel(base)) continue;
    const model = connection.models[table] ?? connection.model(table, base.schema, table);
    await model.syncIndexes();
  }
}

/** Eager startup (server boot, scripts): connect, check the replica set, prepare the database. */
export async function startDatabase(config: Config): Promise<Db> {
  await connectDatabase(config.mongodbUri);
  const database = databaseNameFor(config);
  logger.info({ database }, "preparing database");
  return ensureDatabase(database);
}
