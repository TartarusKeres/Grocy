// Owner WP: P1-12
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll } from "vitest";

import { DEFAULT_USER_SETTINGS } from "@/server/config/defaults";
import {
  TABLE_NAMES,
  type RequestContext,
  type RequestUser,
  type TableName,
  type UserSettingValue,
} from "@/server/contracts";
import type { TestRequestContextOptions } from "@/server/contracts/testing";
import { createFrozenClock } from "@/server/clock";
import { importLegacyTables, storedRows, type LegacyTableData } from "@/server/db/legacy-import";
import { ensureDatabase } from "@/server/db/startup";
import {
  createDbTestContext,
  resetDatabase,
  startTestMongo,
  stopTestMongo,
  uniqueDatabaseName,
} from "@/server/db/testing";

import {
  DROPPED_TABLES,
  fixtureManifest,
  fixturePath,
  tableSnapshot,
  type FixtureManifest,
  type FixtureName,
} from "./fixtures";
import { fixtureSequences } from "./sqlite-oracle";

/** Tables `seedFixture` loads: every legacy table except those of dropped features (ADR-011). */
export const SEEDED_TABLES: readonly TableName[] = TABLE_NAMES.filter(
  (t) => !DROPPED_TABLES.includes(t),
);

/** Options of {@link seedFixture}. */
export interface SeedOptions {
  /** Copy `storage/` to a temporary data directory (default true). */
  readonly storage?: boolean;
  /**
   * Copy `storage/` into this data directory instead of a temporary one (its `storage/` is
   * replaced). Used to reset the data directory of a running server (Playwright).
   */
  readonly dataPath?: string;
  /** Set `process.env.GROCY_FAKE_NOW` to the fixture instant (default true). */
  readonly fakeNow?: boolean;
}

/** What {@link seedFixture} returns. */
export interface SeededFixture {
  readonly fixture: FixtureName;
  readonly database: string;
  readonly manifest: FixtureManifest;
  /** The fixture instant, `YYYY-MM-DD HH:mm:ss`. */
  readonly now: string;
  /** Temporary data directory holding `storage/` (a copy), or `undefined` without storage. */
  readonly dataPath: string | undefined;
  /**
   * A request context on the seeded database as the fixture user (user 1, `ADMIN`): clock frozen
   * at the fixture instant, user settings = the fixture's stored rows over the legacy defaults
   * (like `grocy_user_setting()` in the snapshots), `config.dataPath` = {@link dataPath}.
   */
  context(options?: Omit<TestRequestContextOptions, "database">): RequestContext;
  /** Deletes the temporary data directory (the database is left to the caller). */
  cleanup(): void;
}

function fixtureUser(fixture: FixtureName, id: number): RequestUser {
  const row = storedRows(tableSnapshot(fixture, "users")).find((r) => r.id === id);
  if (!row) throw new Error(`${fixture}: user ${id} not found`);
  const text = (v: unknown) => (v === "" || v === null || v === undefined ? null : String(v));
  const first = text(row.first_name);
  const last = text(row.last_name);
  // GetUserDisplayName(): "first last" trimmed, else the username.
  const display = `${first ?? ""} ${last ?? ""}`.trim();
  return {
    id,
    username: String(row.username),
    first_name: first,
    last_name: last,
    display_name: display === "" ? String(row.username) : display,
    picture_file_name: text(row.picture_file_name),
  };
}

/** The user settings of the fixture user: stored rows (`''` → null) over the legacy defaults. */
export function fixtureUserSettings(fixture: FixtureName): Record<string, UserSettingValue> {
  const userId = fixtureManifest(fixture).user_id;
  const settings: Record<string, UserSettingValue> = { ...DEFAULT_USER_SETTINGS };
  for (const row of storedRows(tableSnapshot(fixture, "user_settings"))) {
    if (row.user_id !== userId) continue;
    settings[String(row.key)] = row.value === "" || row.value === null ? null : String(row.value);
  }
  return settings;
}

/**
 * Loads `oracle/fixtures/<fixture>/dump/*.json` into `database` like a raw SQLite import: the
 * stored values (`''` restored from `empty_strings`), no hooks, no validators, counters from
 * `sqlite_sequence`. Tables of dropped features are emptied, not loaded. Indexes are kept, so a
 * running server can keep using the database. Sets `GROCY_FAKE_NOW` to the fixture instant.
 *
 * The test replica set must be running (`setupFixtureDatabase`, `startTestMongo`).
 */
export async function seedFixture(
  fixture: FixtureName,
  database: string,
  options: SeedOptions = {},
): Promise<SeededFixture> {
  const manifest = fixtureManifest(fixture);
  const db = await ensureDatabase(database);
  const tables: LegacyTableData[] = SEEDED_TABLES.map((table) => ({
    table,
    rows: storedRows(tableSnapshot(fixture, table)),
  }));
  await importLegacyTables(db, tables, {
    sequences: fixtureSequences(fixture),
    clearOthers: TABLE_NAMES.filter((t) => DROPPED_TABLES.includes(t)),
  });

  if (options.fakeNow ?? true) process.env.GROCY_FAKE_NOW = manifest.now;

  let dataPath: string | undefined;
  const storage = fixturePath(fixture, "storage");
  const ownDataPath = options.dataPath === undefined;
  if ((options.storage ?? true) && existsSync(storage)) {
    dataPath = options.dataPath ?? mkdtempSync(path.join(tmpdir(), `grocy-data-${fixture}-`));
    rmSync(path.join(dataPath, "storage"), { recursive: true, force: true });
    cpSync(storage, path.join(dataPath, "storage"), { recursive: true });
  }

  const user = fixtureUser(fixture, manifest.user_id);
  const userSettings = fixtureUserSettings(fixture);
  const clock = createFrozenClock(manifest.now);
  return {
    fixture,
    database,
    manifest,
    now: manifest.now,
    dataPath,
    context(contextOptions = {}) {
      const ctx = createDbTestContext(database, { user, clock, userSettings, ...contextOptions });
      return dataPath ? { ...ctx, config: { ...ctx.config, dataPath } } : ctx;
    },
    cleanup() {
      if (dataPath && ownDataPath) rmSync(dataPath, { recursive: true, force: true });
    },
  };
}

/** What {@link setupFixtureDatabase} returns; valid inside tests and hooks only. */
export interface FixtureDatabase {
  readonly database: string;
  /** The seeded fixture (available after `beforeAll`). */
  readonly seeded: SeededFixture;
  /** Shortcut for `seeded.context(options)`. */
  context(options?: Omit<TestRequestContextOptions, "database">): RequestContext;
  /** Seeds the fixture again (after a test changed data). */
  reseed(): Promise<SeededFixture>;
}

/**
 * Vitest lifecycle for an integration test file on a fixture: starts the test replica set, seeds
 * a fresh database in `beforeAll`, drops it in `afterAll`. Call at the top level of a file.
 *
 *     const fx = setupFixtureDatabase("edge");
 *     it("…", async () => { const rows = await stock_current.query(fx.context()); });
 */
export function setupFixtureDatabase(
  fixture: FixtureName,
  options: SeedOptions = {},
): FixtureDatabase {
  const database = uniqueDatabaseName(`fx_${fixture}`);
  let seeded: SeededFixture | undefined;
  const previousFakeNow = process.env.GROCY_FAKE_NOW;
  const reseed = async () => {
    seeded?.cleanup();
    seeded = await seedFixture(fixture, database, options);
    return seeded;
  };
  beforeAll(async () => {
    await startTestMongo();
    await reseed();
  });
  afterAll(async () => {
    seeded?.cleanup();
    if (previousFakeNow === undefined) delete process.env.GROCY_FAKE_NOW;
    else process.env.GROCY_FAKE_NOW = previousFakeNow;
    await resetDatabase(database).catch(() => undefined);
    await stopTestMongo();
  });
  const current = () => {
    if (!seeded) throw new Error("setupFixtureDatabase: use it inside tests (after beforeAll)");
    return seeded;
  };
  return {
    database,
    get seeded() {
      return current();
    },
    context: (contextOptions) => current().context(contextOptions),
    reseed,
  };
}
