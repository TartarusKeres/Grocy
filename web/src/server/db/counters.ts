// Owner WP: P1-04
import "server-only";

import type { ClientSession, Db } from "mongodb";

import type { StoredDocument } from "./columns";

/**
 * Integer id allocation with SQLite `AUTOINCREMENT` semantics (ADR-002): a new id is one more
 * than the largest id the table ever had (`sqlite_sequence`, here the `_counters` collection
 * `{ _id: "<table>", seq }`) or currently has, whichever is larger. Ids are never reused, also
 * after deleting the row with the largest id.
 */

export const COUNTERS_COLLECTION = "_counters";

interface CounterDocument {
  _id: string;
  seq: number;
}

function counters(db: Db) {
  return db.collection<CounterDocument>(COUNTERS_COLLECTION);
}

async function maxExistingId(db: Db, table: string, session?: ClientSession): Promise<number> {
  const top = await db
    .collection<StoredDocument>(table)
    // Type bracketing: a numeric range only matches numeric ids.
    .find(
      { _id: { $gt: -Infinity } },
      { session, projection: { _id: 1 }, sort: { _id: -1 }, limit: 1 },
    )
    .next();
  return typeof top?._id === "number" ? top._id : 0;
}

/** Allocates the next id of `table` and records it in `_counters`. */
export async function allocateId(db: Db, table: string, session?: ClientSession): Promise<number> {
  // Sequential on purpose: operations of one transaction session must not run concurrently.
  const counter = await counters(db).findOne({ _id: table }, { session });
  const maxId = await maxExistingId(db, table, session);
  const id = Math.max(counter?.seq ?? 0, maxId) + 1;
  await recordId(db, table, id, session);
  return id;
}

/** Raises the counter of `table` to at least `id` (an insert with an explicit id, like SQLite). */
export async function recordId(
  db: Db,
  table: string,
  id: number,
  session?: ClientSession,
): Promise<void> {
  await counters(db).updateOne({ _id: table }, { $max: { seq: id } }, { session, upsert: true });
}

/** The counter of `table` (`sqlite_sequence.seq`), 0 when none was recorded yet. */
export async function getCounter(db: Db, table: string, session?: ClientSession): Promise<number> {
  return (await counters(db).findOne({ _id: table }, { session }))?.seq ?? 0;
}

/**
 * Sets the counter of `table` (importer, fixture seeding). `seq` may be lowered only explicitly
 * through this function; allocation never hands out an id at or below the current maximum.
 */
export async function setCounter(
  db: Db,
  table: string,
  seq: number,
  session?: ClientSession,
): Promise<void> {
  await counters(db).updateOne({ _id: table }, { $set: { seq } }, { session, upsert: true });
}
