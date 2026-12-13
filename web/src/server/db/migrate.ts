// Owner WP: P1-04
import "server-only";

import type { Db } from "mongodb";

import { clock } from "@/server/clock";
import { createLogger } from "@/server/log";

import type { Migration } from "./migrations";

/** The collection that records applied Mongo-side migrations. */
export const MIGRATIONS_COLLECTION = "_migrations";

const logger = createLogger("db.migrate");

interface MigrationRecord {
  _id: string;
  applied_at: string;
}

/**
 * Applies the migrations of `migrations` that `db` has not recorded yet, in order, and records
 * each one in `_migrations` (`{ _id: "<id>", applied_at }`). Returns the ids it applied.
 */
export async function runMigrations(db: Db, migrations: readonly Migration[]): Promise<string[]> {
  const records = db.collection<MigrationRecord>(MIGRATIONS_COLLECTION);
  const applied = new Set((await records.find({}).toArray()).map((r) => r._id));
  const done: string[] = [];
  for (const migration of migrations) {
    if (applied.has(migration.id)) continue;
    logger.debug({ migration: migration.id, database: db.databaseName }, "applying migration");
    await migration.up(db);
    await records.updateOne(
      { _id: migration.id },
      { $setOnInsert: { applied_at: clock.nowLocalString() } },
      { upsert: true },
    );
    done.push(migration.id);
  }
  return done;
}
