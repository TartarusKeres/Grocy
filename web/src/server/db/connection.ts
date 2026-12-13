// Owner WP: P1-04
import "server-only";

import mongoose, { type Connection } from "mongoose";
import type { Db } from "mongodb";

import { getConfig } from "@/server/config";
import type { Config } from "@/server/contracts";
import { createLogger } from "@/server/log";

/**
 * The MongoDB connection (ADR-002): one Mongoose default connection per process, kept on
 * `globalThis` so Next.js dev HMR does not open a new pool on every reload.
 *
 * Everything talks to one MongoDB deployment; the database is chosen per request
 * (`ctx.database`, {@link databaseNameFor}).
 */

const logger = createLogger("db");

// Mongoose operations inside `withTransaction` pick up the session automatically (read models).
mongoose.set("transactionAsyncLocalStorage", true);
mongoose.set("strictQuery", true);

interface ConnectionState {
  uri: string | undefined;
  connecting: Promise<Connection> | undefined;
  /** Per-database readiness (migrations, indexes), see `startup.ts`. */
  readonly ready: Map<string, Promise<void>>;
}

const STATE_KEY = Symbol.for("grocy.db.connection");

function state(): ConnectionState {
  const g = globalThis as { [STATE_KEY]?: ConnectionState };
  g[STATE_KEY] ??= { uri: undefined, connecting: undefined, ready: new Map() };
  return g[STATE_KEY];
}

/** Thrown when the MongoDB server cannot run transactions (it is not a replica set). */
export class ReplicaSetRequiredError extends Error {
  constructor() {
    super(
      "MongoDB must run as a replica set (transactions are required). For a single node: start " +
        "mongod with --replSet rs0 and run rs.initiate() once, then add ?replicaSet=rs0 to the URI.",
    );
    this.name = "ReplicaSetRequiredError";
  }
}

/**
 * Connects the process-wide Mongoose connection (idempotent). `uri` defaults to the configured
 * `MONGODB_URI`. Connecting to another URI closes the current connection first (tests).
 * Fails when the server is not a replica set.
 */
export async function connectDatabase(uri?: string): Promise<Connection> {
  const s = state();
  const target = uri ?? s.uri ?? getConfig().mongodbUri;
  if (s.connecting && s.uri === target) {
    return s.connecting;
  }
  if (s.connecting) {
    await disconnectDatabase();
  }
  s.uri = target;
  s.connecting = (async () => {
    await mongoose.connect(target, { autoIndex: false, autoCreate: false });
    await assertReplicaSet(mongoose.connection);
    logger.debug("connected to MongoDB");
    return mongoose.connection;
  })();
  try {
    return await s.connecting;
  } catch (error) {
    s.connecting = undefined;
    s.uri = undefined;
    await mongoose.disconnect().catch(() => undefined);
    throw error;
  }
}

/** Closes the connection and forgets per-database readiness. */
export async function disconnectDatabase(): Promise<void> {
  const s = state();
  s.connecting = undefined;
  s.uri = undefined;
  s.ready.clear();
  await mongoose.disconnect();
}

/** The connected Mongoose connection (connects on first use). */
export function getConnection(): Promise<Connection> {
  return connectDatabase();
}

/** The per-database readiness cache used by `startup.ts`. */
export function readinessCache(): Map<string, Promise<void>> {
  return state().ready;
}

/** The native driver database `name` on the shared connection (no readiness check). */
export async function nativeDb(name: string): Promise<Db> {
  const connection = await getConnection();
  return connection.getClient().db(name);
}

/** Throws {@link ReplicaSetRequiredError} unless the server is a replica-set member. */
export async function assertReplicaSet(connection: Connection): Promise<void> {
  const hello = (await connection.getClient().db("admin").command({ hello: 1 })) as {
    setName?: string;
  };
  if (!hello.setName) {
    throw new ReplicaSetRequiredError();
  }
}

/**
 * The MongoDB check for `checkPrerequisites(config, { checkMongo })` (P1-03): connects and
 * verifies that the server is a replica set. Throws a readable error otherwise.
 */
export async function checkMongo(mongodbUri: string): Promise<void> {
  await connectDatabase(mongodbUri);
}

/** The database named in the URI path (`mongodb://host/<name>?…`), or `undefined`. */
export function databaseNameFromUri(uri: string): string | undefined {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]*\/([^?]*)/.exec(uri);
  const name = match?.[1] ? decodeURIComponent(match[1]) : "";
  return name === "" ? undefined : name;
}

/** The database name when the URI names none. */
export const DEFAULT_DATABASE_NAME = "grocy";

/**
 * The database of a request (`RequestContext.database`): the URI's database (default `grocy`);
 * in `demo` and `prerelease` mode one database per locale, `<name>_<locale>`, like the legacy
 * per-locale files `grocy_<locale>.db` (`DatabaseService::GetDbFilePath`, ADR-002).
 */
export function databaseNameFor(config: Config, locale?: string): string {
  const base = databaseNameFromUri(config.mongodbUri) ?? DEFAULT_DATABASE_NAME;
  if (config.mode === "demo" || config.mode === "prerelease") {
    return `${base}_${locale ?? config.settings.DEFAULT_LOCALE}`;
  }
  return base;
}
