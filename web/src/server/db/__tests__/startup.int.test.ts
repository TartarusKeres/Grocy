// Owner WP: P1-04
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { TABLE_NAMES, runWithRequestContext } from "@/server/contracts";
import { createTestConfig, createTestRequestContext } from "@/server/contracts/testing";

import {
  ReplicaSetRequiredError,
  checkMongo,
  connectDatabase,
  disconnectDatabase,
  nativeDb,
} from "../connection";
import { MIGRATIONS_COLLECTION, runMigrations } from "../migrate";
import { MIGRATIONS, type Migration } from "../migrations";
import { isStubModel, modelFor } from "../model-for";
import { models } from "../models/index";
import { legacyModel, legacySchema } from "../schema";
import { ensureDatabase, startDatabase, syncModelIndexes } from "../startup";
import { resetDatabase, startTestMongo, stopTestMongo, uniqueDatabaseName } from "../testing";

describe("replica-set check", () => {
  let standalone: MongoMemoryServer;

  beforeAll(async () => {
    standalone = await MongoMemoryServer.create();
  });

  afterAll(async () => {
    await disconnectDatabase();
    await standalone.stop();
  });

  it("refuses a standalone server (transactions need a replica set)", async () => {
    await expect(connectDatabase(standalone.getUri())).rejects.toThrow(ReplicaSetRequiredError);
    await expect(checkMongo(standalone.getUri())).rejects.toThrow(
      "MongoDB must run as a replica set",
    );
  });
});

describe("database startup", () => {
  let uri: string;
  const database = uniqueDatabaseName("p1_04_startup");

  beforeAll(async () => {
    uri = await startTestMongo();
  });

  afterAll(async () => {
    await resetDatabase(database);
    await stopTestMongo();
  });

  it("is idempotent across connect calls and accepts a replica set", async () => {
    const first = await connectDatabase(uri);
    expect(await connectDatabase(uri)).toBe(first);
    await expect(checkMongo(uri)).resolves.toBeUndefined();
  });

  it("migrates a database once: collections and the _migrations record", async () => {
    const db = await ensureDatabase(database);
    const names = new Set((await db.listCollections().toArray()).map((c) => c.name));
    for (const table of TABLE_NAMES) expect(names.has(table), table).toBe(true);
    expect(names.has("_counters") && names.has("_meta")).toBe(true);
    const records = await db.collection(MIGRATIONS_COLLECTION).find().toArray();
    expect(records.map((r) => r._id)).toEqual(MIGRATIONS.map((m) => m.id));
    expect(await runMigrations(db, MIGRATIONS)).toEqual([]);
  });

  it("applies new migrations in order and records each", async () => {
    const db = await nativeDb(database);
    const applied: string[] = [];
    const extra: Migration[] = [
      { id: "9001-a", up: () => Promise.resolve(void applied.push("a")) },
      { id: "9002-b", up: () => Promise.resolve(void applied.push("b")) },
    ];
    expect(await runMigrations(db, [...MIGRATIONS, ...extra])).toEqual(["9001-a", "9002-b"]);
    expect(applied).toEqual(["a", "b"]);
    expect(await runMigrations(db, [...MIGRATIONS, ...extra])).toEqual([]);
  });

  it("starts from a config: the configured database is prepared", async () => {
    const name = uniqueDatabaseName("p1_04_cfg");
    const config = createTestConfig();
    const db = await startDatabase({
      ...config,
      mongodbUri: uri.replace(/\/(\?|$)/, `/${name}$1`),
    });
    expect(db.databaseName).toBe(name);
    await resetDatabase(name);
  });

  it("syncs indexes of real models only and binds models to a database", async () => {
    expect(isStubModel(models.batteries)).toBe(true);
    expect(isStubModel(models.products)).toBe(false);
    await expect(syncModelIndexes(database)).resolves.toBeUndefined();
    expect(await modelFor(database, "batteries")).toBe(models.batteries);
    const bound = await modelFor(database, "products");
    expect(bound).not.toBe(models.products);
    expect(bound.db.name).toBe(database);
  });
});

describe("legacy schema", () => {
  it("serialises the legacy row, applies TABLE_SCHEMA defaults and accepts '' as NOT NULL", async () => {
    const Model = mongoose.model(
      "p1_04_schema_locations",
      legacySchema("locations", {
        name: { type: String, required: true },
        description: String,
        row_created_timestamp: String,
        is_freezer: Number,
        active: Number,
      }),
    );
    const ctx = createTestRequestContext({});
    const doc = runWithRequestContext(ctx, () => new Model({ _id: 4, name: "", description: "d" }));
    await expect(doc.validate()).resolves.toBeUndefined();
    const json = doc.toJSON() as Record<string, unknown>;
    expect(Object.keys(json)).toEqual([
      "id",
      "name",
      "description",
      "row_created_timestamp",
      "is_freezer",
      "active",
    ]);
    expect(json).toEqual({
      id: 4,
      name: null,
      description: "d",
      row_created_timestamp: "2026-01-15 12:00:00",
      is_freezer: 0,
      active: 1,
    });
    expect(doc.toObject()).toEqual(json);
    const registered = legacyModel("shopping_lists", { name: String, description: String });
    expect(legacyModel("shopping_lists", {})).toBe(registered);
    expect(registered.collection.collectionName).toBe("shopping_lists");
  });
});
