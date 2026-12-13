// Owner WP: P1-09
import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import type { TableName } from "@/server/contracts";
import { rowToDocument } from "@/server/db/columns";
import { setCounter } from "@/server/db/counters";
import { ensureDatabase } from "@/server/db/startup";

/**
 * Minimal fixture seeding for P1-09's tests (P1-12's seeding helpers were not available yet):
 * loads `oracle/fixtures/<fixture>/dump/<table>.json` with `''` cells restored.
 */

export type FixtureName = "empty" | "demo" | "edge";

interface Snapshot {
  readonly columns: readonly string[];
  readonly empty_strings: Readonly<Record<string, readonly number[]>>;
  readonly rows: readonly Record<string, unknown>[];
}

const FIXTURES = path.resolve(process.cwd(), "..", "oracle", "fixtures");

export function readSnapshot(fixture: FixtureName, kind: "dump" | "views", name: string): Snapshot {
  return JSON.parse(
    readFileSync(path.join(FIXTURES, fixture, kind, `${name}.json`), "utf8"),
  ) as Snapshot;
}

/** Rows of a snapshot with `''` restored where `empty_strings` lists them. */
export function snapshotRows(snapshot: Snapshot): Record<string, unknown>[] {
  const rows = snapshot.rows.map((r) => ({ ...r }));
  for (const [column, indexes] of Object.entries(snapshot.empty_strings)) {
    for (const i of indexes) rows[i]![column] = "";
  }
  return rows;
}

/** Replaces `tables` in `database` with the fixture's rows. */
export async function seedTables(
  database: string,
  fixture: FixtureName,
  tables: readonly TableName[],
): Promise<void> {
  const db = await ensureDatabase(database);
  for (const table of tables) {
    const rows = snapshotRows(readSnapshot(fixture, "dump", table));
    const collection = db.collection<{ _id: number }>(table);
    await collection.deleteMany({});
    if (rows.length > 0) {
      await collection.insertMany(rows.map((r) => rowToDocument(table, r, Number(r.id))));
    }
    await setCounter(db, table, Math.max(0, ...rows.map((r) => Number(r.id))));
  }
}
