// Owner WP: P1-12
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";

/**
 * Vitest `globalSetup` of the `integration` project: one single-node `MongoMemoryReplSet` for the
 * whole run, shared by every worker through `GROCY_TEST_MONGODB_URI` (each test file still gets
 * its own database, `setupTestDatabase`/`setupFixtureDatabase`). If `GROCY_TEST_MONGODB_URI` is
 * already set (CI's `mongo:8.3` service, a local replica set), it is used as is.
 */
let replSet: MongoMemoryReplSet | undefined;

export async function setup(project: TestProject): Promise<void> {
  if (!process.env.GROCY_TEST_MONGODB_URI) {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: "wiredTiger" },
    });
    process.env.GROCY_TEST_MONGODB_URI = replSet.getUri();
  }
  project.provide("mongodbUri", process.env.GROCY_TEST_MONGODB_URI);
}

export async function teardown(): Promise<void> {
  if (replSet) {
    delete process.env.GROCY_TEST_MONGODB_URI;
    await replSet.stop();
    replSet = undefined;
  }
}

declare module "vitest" {
  export interface ProvidedContext {
    mongodbUri: string;
  }
}
