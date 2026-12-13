// Owner WP: P1-12
import { expect } from "vitest";

import type { ReadModel, Repository, RequestContext, ViewName } from "@/server/contracts";
import { documentToRow, type StoredDocument } from "@/server/db/columns";
import { LEGACY_CONSTRAINT_PREFIX } from "@/server/db/errors";
import { isLegacyTable } from "@/server/db/legacy-import";
import { createRepository } from "@/server/db/repository";
import { nativeDb } from "@/server/db/connection";
import {
  resetDatabase,
  startTestMongo,
  stopTestMongo,
  uniqueDatabaseName,
} from "@/server/db/testing";
import { getReadModel } from "@/server/readmodels";

import { diffRows, formatRowDiff, type Row } from "./compare";
import {
  DROPPED_TABLES,
  DROPPED_VIEWS,
  fixtureManifest,
  viewSnapshot,
  type FixtureName,
} from "./fixtures";
import { seedFixture, type SeededFixture } from "./seed";
import { sqliteOracle, type SqliteOracle } from "./sqlite-oracle";

// ---------------------------------------------------------------------------------------------
// Read models

/** Options of {@link expectReadModelParity}. */
export interface ReadModelParityOptions {
  /** Compare in snapshot order instead of as multisets (only if a consumer relies on it). */
  readonly ordered?: boolean;
  /** Context overrides (default: the fixture user and settings at the fixture instant). */
  readonly context?: (seeded: SeededFixture) => RequestContext;
  /** The read model to test instead of the registered one (helper self-tests). */
  readonly model?: ReadModel<object>;
}

// One seeded database per fixture and worker, shared by all read-model parity tests (read-only).
const SHARED_KEY = Symbol.for("grocy.tests.sharedFixtures");
function sharedFixtures(): Map<FixtureName, Promise<SeededFixture>> {
  const g = globalThis as { [SHARED_KEY]?: Map<FixtureName, Promise<SeededFixture>> };
  g[SHARED_KEY] ??= new Map();
  return g[SHARED_KEY];
}

/**
 * A database seeded with `fixture`, shared by every caller in this worker. Never write to it:
 * use `setupFixtureDatabase` for tests that change data.
 */
export function sharedFixture(fixture: FixtureName): Promise<SeededFixture> {
  const cache = sharedFixtures();
  let seeded = cache.get(fixture);
  if (!seeded) {
    seeded = (async () => {
      // Never released: the replica set lives as long as the worker (globalSetup owns it).
      await startTestMongo();
      return seedFixture(fixture, uniqueDatabaseName(`shared_${fixture}`), { storage: false });
    })();
    cache.set(fixture, seeded);
    seeded.catch(() => cache.delete(fixture));
  }
  return seeded;
}

/**
 * Proves that the read model of `view` returns `oracle/fixtures/<fixture>/views/<view>.json` on
 * the seeded fixture (user 1 at the fixture instant): same columns in legacy order on every row,
 * same rows as a multiset, numbers numerically (harness rule 1). Fails with a readable list of
 * missing and unexpected rows. A stub read model fails with "still a stub".
 */
export async function expectReadModelParity(
  view: ViewName,
  fixture: FixtureName,
  options: ReadModelParityOptions = {},
): Promise<void> {
  if (DROPPED_VIEWS.includes(view)) {
    throw new Error(`${view} belongs to a feature dropped by ADR-011: no parity test`);
  }
  const model = options.model ?? getReadModel(view);
  if (model.stub) {
    throw new Error(`read model ${view} is still a stub: implement it before testing parity`);
  }
  const snapshot = viewSnapshot(fixture, view);
  expect(model.columns, `${view}: columns (legacy order)`).toEqual(snapshot.columns);

  const seeded = await sharedFixture(fixture);
  const ctx = options.context ? options.context(seeded) : seeded.context();
  const rows = (await model.query(ctx)) as Row[];

  const badKeys = rows.findIndex((r) => Object.keys(r).join(",") !== snapshot.columns.join(","));
  if (badKeys !== -1) {
    expect(Object.keys(rows[badKeys] ?? {}), `${view}: keys of row ${badKeys}`).toEqual(
      snapshot.columns,
    );
  }
  const report = formatRowDiff(
    `${view} on ${fixture} (${snapshot.rows.length} legacy rows, ${rows.length} rows)`,
    diffRows(snapshot.rows, rows, { ordered: options.ordered }),
  );
  if (report) throw new Error(report);
}

// ---------------------------------------------------------------------------------------------
// Hooks

/** What runs on the legacy side: SQL text (`;`-separated statements) or a function. */
export type LegacyStatement = string | readonly string[] | ((oracle: SqliteOracle) => void);

/** What runs on the new side. */
export type RepositoryCall = (repository: Repository, ctx: RequestContext) => unknown;

/** Columns whose values written during the test are masked (SQLite uses the real time). */
export const TIMESTAMP_COLUMNS: readonly string[] = [
  "row_created_timestamp",
  "row_updated_timestamp",
];
export const MASKED_TIMESTAMP = "<written-during-test>";

/** Options of {@link expectTriggerParity}. */
export interface TriggerParityOptions {
  /** Columns left out of the comparison, per table or for all tables (`"*"`). */
  readonly ignoreColumns?: Readonly<Record<string, readonly string[]>>;
  /** Context overrides for the repository call (default: fixture user at the fixture instant). */
  readonly context?: (seeded: SeededFixture) => RequestContext;
}

/** What {@link expectTriggerParity} observed (for further assertions). */
export interface TriggerParityResult {
  /** The SQLite error message, if the legacy statement failed. */
  readonly legacyError: string | undefined;
  /** The repository error message without the legacy PDO prefix, if the call failed. */
  readonly error: string | undefined;
  /** Compared rows per table (legacy, after masking). */
  readonly tables: Readonly<Record<string, Row[]>>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function normaliseRows(
  rows: readonly Row[],
  table: string,
  now: string,
  options: TriggerParityOptions,
): Row[] {
  const ignored = new Set([
    ...(options.ignoreColumns?.["*"] ?? []),
    ...(options.ignoreColumns?.[table] ?? []),
  ]);
  return rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (ignored.has(key)) continue;
      out[key] =
        TIMESTAMP_COLUMNS.includes(key) && typeof value === "string" && value >= now
          ? MASKED_TIMESTAMP
          : value;
    }
    return out;
  });
}

async function mongoTable(database: string, table: string): Promise<Row[]> {
  if (!isLegacyTable(table)) throw new Error(`${table} is not a legacy table`);
  const docs = await (
    await nativeDb(database)
  )
    .collection<StoredDocument>(table)
    .find({}, { sort: { _id: 1 } })
    .toArray();
  return docs.map((doc) => documentToRow(table, doc, { emptyAsNull: false }));
}

/**
 * Proves that a hook behaves like its legacy trigger. Runs `sqlStatement` on a copy of the
 * fixture's `grocy.db` (with the legacy triggers) and `repositoryCall` on a fresh MongoDB seeded
 * with the same fixture (registered hooks), then compares `tablesToCompare` row by row in id order
 * with stored values (`''` ≠ NULL). Errors must match too: a `RAISE(ABORT, 'msg')` on the legacy
 * side must surface as the same message (the legacy PDO prefix is stripped). Timestamps written
 * during the test (`row_created_timestamp`/`row_updated_timestamp` ≥ the fixture instant) are
 * masked on both sides. Tables of dropped features are skipped.
 *
 *     await expectTriggerParity(
 *       "edge",
 *       "DELETE FROM products WHERE id = 3",
 *       (repo) => repo.delete("products", 3),
 *       ["products", "product_barcodes", "stock"],
 *     );
 */
export async function expectTriggerParity(
  fixture: FixtureName,
  sqlStatement: LegacyStatement,
  repositoryCall: RepositoryCall,
  tablesToCompare: readonly string[],
  options: TriggerParityOptions = {},
): Promise<TriggerParityResult> {
  const now = fixtureManifest(fixture).now;
  const tables = tablesToCompare.filter((t) => !DROPPED_TABLES.includes(t));
  for (const t of tables) {
    if (!isLegacyTable(t)) throw new Error(`${t} is not a legacy table`);
  }

  const oracle = sqliteOracle(fixture);
  const database = uniqueDatabaseName(`trg_${fixture}`);
  await startTestMongo();
  try {
    let legacyError: string | undefined;
    try {
      if (typeof sqlStatement === "function") sqlStatement(oracle);
      else for (const sql of [sqlStatement].flat()) oracle.exec(sql);
    } catch (error) {
      legacyError = errorMessage(error);
    }

    const seeded = await seedFixture(fixture, database, { storage: false });
    let error: string | undefined;
    try {
      const ctx = options.context ? options.context(seeded) : seeded.context();
      await repositoryCall(createRepository(ctx), ctx);
    } catch (e) {
      const message = errorMessage(e);
      error = message.startsWith(LEGACY_CONSTRAINT_PREFIX)
        ? message.slice(LEGACY_CONSTRAINT_PREFIX.length)
        : message;
    }
    expect(error, "error (legacy message expected)").toBe(legacyError);

    const compared: Record<string, Row[]> = {};
    const reports: string[] = [];
    for (const table of tables) {
      const expected = normaliseRows(oracle.table(table), table, now, options);
      const actual = normaliseRows(await mongoTable(database, table), table, now, options);
      compared[table] = expected;
      const report = formatRowDiff(table, diffRows(expected, actual, { ordered: true }));
      if (report) reports.push(report);
    }
    if (reports.length > 0) {
      throw new Error(`trigger parity on ${fixture}:\n${reports.join("\n")}`);
    }
    return { legacyError, error, tables: compared };
  } finally {
    oracle.close();
    await resetDatabase(database).catch(() => undefined);
    await stopTestMongo();
  }
}
