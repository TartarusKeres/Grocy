// Owner WP: P1-12
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import Database from "better-sqlite3";

import { DEFAULT_USER_SETTINGS } from "@/server/config/defaults";

import { fixtureManifest, fixturePath, type FixtureName } from "./fixtures";

/**
 * The legacy database as the oracle for hook tests: `better-sqlite3` on a temporary copy of
 * `oracle/fixtures/<fixture>/grocy.db`, with the user-defined SQL functions of
 * `DatabaseService::GetDbConnectionRaw()` registered the way `oracle/fixtures/_build/export.php`
 * does (`regexp`, `grocy_user_setting` for the manifest user, `ceil`). Triggers fire as in legacy
 * (`recursive_triggers` off, the SQLite default). Values are the stored ones: `''` stays `''`.
 *
 * Time: SQLite's `datetime('now', 'localtime')` uses the real time; compare such columns with the
 * timestamp masking of `expectTriggerParity` or ignore them.
 */
export interface SqliteOracle {
  readonly fixture: FixtureName;
  readonly db: Database.Database;
  /** Path of the temporary copy. */
  readonly file: string;
  /** Runs one or more statements (`;`-separated allowed, no parameters) or one with parameters. */
  exec(sql: string, params?: readonly unknown[] | Record<string, unknown>): void;
  /** All rows of a query. */
  all(
    sql: string,
    params?: readonly unknown[] | Record<string, unknown>,
  ): Record<string, unknown>[];
  /** The stored rows of `table` ordered by `id` (rowid for tables without `id`). */
  table(name: string): Record<string, unknown>[];
  /** `sqlite_sequence` as table → seq. */
  sequences(): Record<string, number>;
  /** Closes the database and deletes the copy. */
  close(): void;
}

/** PDO hands PHP callback results to SQLite like this: int/float/null as such, the rest as text. */
function phpToSqlite(value: unknown): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "1" : "";
  return String(value);
}

export function sqliteOracle(fixture: FixtureName): SqliteOracle {
  const dir = mkdtempSync(path.join(tmpdir(), `grocy-oracle-${fixture}-`));
  const file = path.join(dir, "grocy.db");
  copyFileSync(fixturePath(fixture, "grocy.db"), file);
  const db = new Database(file);
  const userId = fixtureManifest(fixture).user_id;

  db.function("regexp", (pattern: unknown, value: unknown) =>
    new RegExp(String(pattern ?? ""), "u").test(String(value ?? "")) ? 1 : 0,
  );
  // A second connection: a user function cannot run a query on the connection that calls it. It
  // sees committed data, which is all a single autocommit statement needs.
  const settingsDb = new Database(file, { readonly: true });
  const settingStatement = settingsDb.prepare<[number, string], { value: unknown }>(
    "SELECT value FROM user_settings WHERE user_id = ? AND key = ?",
  );
  db.function("grocy_user_setting", (key: unknown) => {
    const row = settingStatement.get(userId, String(key));
    if (row) return row.value === "" ? null : phpToSqlite(row.value);
    return phpToSqlite(DEFAULT_USER_SETTINGS[String(key)]);
  });
  db.function("ceil", (value: unknown) => Math.ceil(Number(value ?? 0)));

  const bind = (params?: readonly unknown[] | Record<string, unknown>) =>
    params === undefined ? [] : [params];

  return {
    fixture,
    db,
    file,
    exec(sql, params) {
      if (params === undefined) db.exec(sql);
      else db.prepare(sql).run(...bind(params));
    },
    all(sql, params) {
      return db.prepare(sql).all(...bind(params)) as Record<string, unknown>[];
    },
    table(name) {
      const hasId = (db.prepare(`PRAGMA table_info("${name}")`).all() as { name: string }[]).some(
        (c) => c.name === "id",
      );
      return db
        .prepare(`SELECT * FROM "${name}" ORDER BY ${hasId ? "id" : "rowid"}`)
        .all() as Record<string, unknown>[];
    },
    sequences() {
      const rows = db.prepare("SELECT name, seq FROM sqlite_sequence").all() as {
        name: string;
        seq: number;
      }[];
      return Object.fromEntries(rows.map((r) => [r.name, r.seq]));
    },
    close() {
      if (settingsDb.open) settingsDb.close();
      if (db.open) db.close();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** `sqlite_sequence` of a fixture's `grocy.db` (read-only, no copy). */
export function fixtureSequences(fixture: FixtureName): Record<string, number> {
  const db = new Database(fixturePath(fixture, "grocy.db"), {
    readonly: true,
    fileMustExist: true,
  });
  try {
    const rows = db.prepare("SELECT name, seq FROM sqlite_sequence").all() as {
      name: string;
      seq: number;
    }[];
    return Object.fromEntries(rows.map((r) => [r.name, r.seq]));
  } finally {
    db.close();
  }
}
