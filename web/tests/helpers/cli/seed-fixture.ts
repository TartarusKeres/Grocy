// Owner WP: P1-12
// Seeds a fixture into the database of a running app (Playwright fixture reset):
//   node --conditions=react-server --import tsx tests/helpers/cli/seed-fixture.ts <fixture>
// Uses GROCY_MONGODB_URI (database from the URI, default "grocy") and, if set, copies the
// fixture's storage/ into GROCY_DATAPATH. `react-server` makes "server-only" importable.
import { connectDatabase, databaseNameFromUri, disconnectDatabase } from "@/server/db/connection";

import { assertFixture } from "../fixtures";
import { seedFixture } from "../seed";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/grocy?replicaSet=rs0";

async function main(): Promise<void> {
  const fixture = process.argv[2] ?? "";
  assertFixture(fixture);
  const uri = process.env.GROCY_MONGODB_URI || DEFAULT_URI;
  const dataPath = process.env.GROCY_DATAPATH || undefined;
  await connectDatabase(uri);
  try {
    await seedFixture(fixture, databaseNameFromUri(uri) ?? "grocy", {
      fakeNow: false,
      storage: dataPath !== undefined,
      ...(dataPath ? { dataPath } : {}),
    });
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`seed-fixture: ${error instanceof Error ? error.stack : String(error)}\n`);
  process.exitCode = 1;
});
