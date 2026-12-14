// Owner WP: P1-04
import "server-only";

import type { ClientSession, Db } from "mongodb";

import type { StoredDocument } from "./columns";
import { transactionLocal } from "./transaction";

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

/**
 * Tables that already allocated an id in the running transaction attempt (FIX-003). From then on
 * the counter is at least every id of the table: ids inserted in the transaction went through
 * {@link allocateId} or {@link recordId}, and the ones before were checked by the first
 * allocation. So later allocations skip the `maxExistingId` read.
 */
const ALLOCATED = Symbol("counters.allocated");

/**
 * Allocates the next id of `table` and records it in `_counters`: one `findOneAndUpdate` that
 * returns `max(seq, largest existing id) + 1` and stores it, plus the largest-id read on the
 * table's first allocation in a transaction.
 */
export async function allocateId(db: Db, table: string, session?: ClientSession): Promise<number> {
  const allocated = session ? transactionLocal(ALLOCATED, () => new Set<string>()) : undefined;
  const key = `${db.databaseName}\u0000${table}`;
  // Sequential on purpose: operations of one transaction session must not run concurrently.
  const maxId = allocated?.has(key) ? 0 : await maxExistingId(db, table, session);
  const counter = await counters(db).findOneAndUpdate(
    { _id: table },
    [{ $set: { seq: { $add: [{ $max: [{ $ifNull: ["$seq", 0] }, maxId] }, 1] } } }],
    { session, upsert: true, returnDocument: "after" },
  );
  if (!counter) throw new Error(`Could not allocate an id of ${table}`);
  allocated?.add(key);
  return counter.seq;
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
  // A lowered counter must be checked against the existing ids again.
  if (session)
    transactionLocal(ALLOCATED, () => new Set<string>())?.delete(
      `${db.databaseName}\u0000${table}`,
    );
}
