// Owner WP: P8-03
// Loads the large performance dataset (oracle/fixtures-large/large/dump) into the database of
// GROCY_MONGODB_URI, like `seedFixture` loads an oracle fixture (raw import, no hooks):
//   node --conditions=react-server --import tsx tests/perf/seed-large.ts [dataset-dir]
// The dataset is built by oracle/fixtures-large/build.sh (legacy app + .devtools generators).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Database from "better-sqlite3";

import { TABLE_NAMES } from "@/server/contracts";
import { connectDatabase, databaseNameFromUri, disconnectDatabase } from "@/server/db/connection";
import {
  importLegacyTables,
  isLegacyTable,
  storedRows,
  type LegacySnapshot,
  type LegacyTableData,
} from "@/server/db/legacy-import";
import { ensureDatabase } from "@/server/db/startup";

import { DROPPED_TABLES } from "../helpers/fixtures";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/grocy?replicaSet=rs0";
const DEFAULT_DIR = fileURLToPath(new URL("../../../oracle/fixtures-large/large", import.meta.url));

function sequences(dbFile: string): Record<string, number> {
  const db = new Database(dbFile, { readonly: true, fileMustExist: true });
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

async function main(): Promise<void> {
  const dir = path.resolve(process.argv[2] ?? DEFAULT_DIR);
  const uri = process.env.GROCY_MONGODB_URI || DEFAULT_URI;
  const tables: LegacyTableData[] = [];
  for (const file of readdirSync(path.join(dir, "dump"))) {
    const table = path.basename(file, ".json");
    if (!isLegacyTable(table) || DROPPED_TABLES.includes(table)) continue;
    const snapshot = JSON.parse(
      readFileSync(path.join(dir, "dump", file), "utf8"),
    ) as LegacySnapshot;
    tables.push({ table, rows: storedRows(snapshot) });
  }
  await connectDatabase(uri);
  try {
    const db = await ensureDatabase(databaseNameFromUri(uri) ?? "grocy");
    await importLegacyTables(db, tables, {
      sequences: sequences(path.join(dir, "grocy.db")),
      clearOthers: TABLE_NAMES.filter((t) => DROPPED_TABLES.includes(t)),
    });
    const rows = tables.reduce((n, t) => n + t.rows.length, 0);
    process.stdout.write(`seed-large: ${tables.length} tables, ${rows} rows from ${dir}\n`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`seed-large: ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
