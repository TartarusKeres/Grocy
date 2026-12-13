// Owner WP: P1-04
import "server-only";

import { randomUUID } from "node:crypto";

import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll } from "vitest";

import type { Repository, RequestContext } from "@/server/contracts";
import {
  createTestRequestContext,
  type TestRequestContextOptions,
} from "@/server/contracts/testing";

import { connectDatabase, disconnectDatabase, nativeDb, readinessCache } from "./connection";
import { createRepository, type RepositoryOptions } from "./repository";
import { afterCommit } from "./transaction";

/**
 * MongoDB for integration tests (`*.int.test.ts`): a single-node `MongoMemoryReplSet`
 * (transactions need a replica set) started once per test worker, and one fresh database per test
 * file. Set `GROCY_TEST_MONGODB_URI` to use an existing replica set instead (a Vitest
 * `globalSetup` can start one for all workers, P1-12).
 *
 *     const db = setupTestDatabase();
 *     it("…", async () => {
 *       const repo = db.repository();
 *       await repo.insert("locations", { name: "Fridge" });
 *     });
 */

const STATE_KEY = Symbol.for("grocy.db.testing");

interface TestMongoState {
  replSet?: MongoMemoryReplSet;
  starting?: Promise<string>;
  users: number;
}

function state(): TestMongoState {
  const g = globalThis as { [STATE_KEY]?: TestMongoState };
  g[STATE_KEY] ??= { users: 0 };
  return g[STATE_KEY];
}

/** Starts (once per worker) the test replica set and connects the data layer; returns its URI. */
export async function startTestMongo(): Promise<string> {
  const s = state();
  s.users++;
  s.starting ??= (async () => {
    const external = process.env.GROCY_TEST_MONGODB_URI;
    if (external) return external;
    s.replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: "wiredTiger" },
    });
    return s.replSet.getUri();
  })();
  const uri = await s.starting;
  await connectDatabase(uri);
  return uri;
}

/** Releases {@link startTestMongo}; the last user disconnects and stops the replica set. */
export async function stopTestMongo(): Promise<void> {
  const s = state();
  s.users = Math.max(0, s.users - 1);
  if (s.users > 0) return;
  await disconnectDatabase();
  const replSet = s.replSet;
  s.replSet = undefined;
  s.starting = undefined;
  await replSet?.stop();
}

/** A unique database name for one test file (`<prefix>_<random>`). */
export function uniqueDatabaseName(prefix = "test"): string {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

/** Drops `database` and forgets its readiness, so the next use migrates it afresh. */
export async function resetDatabase(database: string): Promise<void> {
  await (await nativeDb(database)).dropDatabase();
  readinessCache().delete(database);
}

/** A request context on `database` whose `afterCommit` uses the transaction layer. */
export function createDbTestContext(
  database: string,
  options: Omit<TestRequestContextOptions, "database"> = {},
): RequestContext {
  return { ...createTestRequestContext({ ...options, database }), afterCommit };
}

/** What {@link setupTestDatabase} returns. */
export interface TestDatabase {
  /** The database of this test file. */
  readonly database: string;
  /** A request context on this database (test user, frozen clock unless given). */
  context(options?: Omit<TestRequestContextOptions, "database">): RequestContext;
  /** A repository on this database (with the registry hooks unless `options.hooks` is given). */
  repository(options?: RepositoryOptions, ctx?: RequestContext): Repository;
  /** Drops the database (it is migrated again on next use). */
  reset(): Promise<void>;
}

/**
 * Registers `beforeAll`/`afterAll` that start the test replica set and drop this file's database
 * afterwards. Call it at the top level of a test file (or of a `describe`).
 */
export function setupTestDatabase(prefix = "test"): TestDatabase {
  const database = uniqueDatabaseName(prefix);
  beforeAll(async () => {
    await startTestMongo();
  });
  afterAll(async () => {
    await resetDatabase(database).catch(() => undefined);
    await stopTestMongo();
  });
  const context = (options: Omit<TestRequestContextOptions, "database"> = {}) =>
    createDbTestContext(database, options);
  return {
    database,
    context,
    repository: (options = {}, ctx = context()) => createRepository(ctx, options),
    reset: () => resetDatabase(database),
  };
}
