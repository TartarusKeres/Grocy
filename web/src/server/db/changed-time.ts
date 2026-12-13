// Owner WP: P1-04
import "server-only";

import type { ClientSession } from "mongodb";

import { formatLocalDateTime, parseFakeNow } from "@/server/clock";
import type { Clock } from "@/server/contracts";

import { nativeDb } from "./connection";

/**
 * The DB-changed time (replaces the legacy SQLite file mtime, data-model.md): the `_meta`
 * document `{ _id: "db_changed_time", value: "YYYY-MM-DD HH:mm:ss" }` (local time). The
 * transaction layer bumps it once after every committed write transaction.
 */

export const META_COLLECTION = "_meta";
export const DB_CHANGED_TIME_ID = "db_changed_time";

interface MetaDocument {
  _id: string;
  value: string;
  /** Number of bumps (committed write transactions); diagnostics and tests. */
  change_count?: number;
}

async function meta(database: string) {
  return (await nativeDb(database)).collection<MetaDocument>(META_COLLECTION);
}

/**
 * Port of `DatabaseService::GetDbChangedTime`: the last change, `YYYY-MM-DD HH:mm:ss`. A database
 * that was never written gets the current time recorded (the legacy file always had an mtime).
 */
export async function getDbChangedTime(database: string, clock: Clock): Promise<string> {
  const collection = await meta(database);
  const doc = await collection.findOneAndUpdate(
    { _id: DB_CHANGED_TIME_ID },
    { $setOnInsert: { value: clock.nowLocalString() } },
    { upsert: true, returnDocument: "after" },
  );
  return doc?.value ?? clock.nowLocalString();
}

/**
 * Port of `DatabaseService::SetDbChangedTime($dateTime)` (`touch` of the DB file). Accepts
 * `YYYY-MM-DD HH:mm:ss` (local) or ISO 8601 and stores the local `YYYY-MM-DD HH:mm:ss` form.
 */
export async function setDbChangedTime(
  database: string,
  dateTime: string,
  session?: ClientSession,
): Promise<void> {
  const value = formatLocalDateTime(parseFakeNow(dateTime));
  const collection = await meta(database);
  await collection.updateOne(
    { _id: DB_CHANGED_TIME_ID },
    { $set: { value } },
    { upsert: true, session },
  );
}

/** Sets the DB-changed time to now and counts the change (after a committed write). */
export async function bumpDbChangedTime(database: string, clock: Clock): Promise<void> {
  const collection = await meta(database);
  await collection.updateOne(
    { _id: DB_CHANGED_TIME_ID },
    { $set: { value: clock.nowLocalString() }, $inc: { change_count: 1 } },
    { upsert: true },
  );
}

/** How many committed write transactions bumped the DB-changed time (0 if none). */
export async function getDbChangeCount(database: string): Promise<number> {
  const collection = await meta(database);
  return (await collection.findOne({ _id: DB_CHANGED_TIME_ID }))?.change_count ?? 0;
}
