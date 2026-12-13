// Owner WP: P5-02 (adopted, unowned)
// Replaces the rows of one table in the database of a running app (Playwright tests that need
// rows no fixture has, e.g. sessions):
//   node --conditions=react-server --import tsx tests/helpers/cli/seed-rows.ts <table> '<json rows>'
// Rows are legacy stored values with an integer `id`. Uses GROCY_MONGODB_URI like seed-fixture.ts.
import { TABLE_NAMES, type TableName } from "@/server/contracts";
import { connectDatabase, databaseNameFromUri, disconnectDatabase } from "@/server/db/connection";
import { ensureDatabase } from "@/server/db/startup";
import { importLegacyTables } from "@/server/db/legacy-import";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/grocy?replicaSet=rs0";

async function main(): Promise<void> {
  const table = process.argv[2] ?? "";
  if (!(TABLE_NAMES as readonly string[]).includes(table))
    throw new Error(`Unknown table ${table}`);
  const rows = JSON.parse(process.argv[3] ?? "[]") as Record<string, unknown>[];
  const uri = process.env.GROCY_MONGODB_URI || DEFAULT_URI;
  await connectDatabase(uri);
  try {
    const db = await ensureDatabase(databaseNameFromUri(uri) ?? "grocy");
    await importLegacyTables(db, [{ table: table as TableName, rows: rows as never }]);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`seed-rows: ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
