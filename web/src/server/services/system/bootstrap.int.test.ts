import { describe, expect, it } from "vitest";

import { verifyPassword } from "@/server/auth/passwords";
import { TABLE_NAMES, type TableName } from "@/server/contracts";
import { getCounter } from "@/server/db/counters";
import { storedRows } from "@/server/db/legacy-import";
import { createRepository } from "@/server/db/repository";
import { ensureDatabase } from "@/server/db/startup";
import { setupTestDatabase } from "@/server/db/testing";

import { DROPPED_TABLES, fixtureSequences, tableSnapshot } from "../../../../tests/helpers";
import { BOOTSTRAP_META_ID, bootstrapDatabase, ensureDefaultLocation } from "./bootstrap";

const IGNORED = new Set(["row_created_timestamp", "password"]);

function strip(rows: readonly object[]) {
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row).filter(([k]) => !IGNORED.has(k))),
  );
}

const COMPARED_TABLES = TABLE_NAMES.filter(
  (t) => !DROPPED_TABLES.includes(t) && !t.startsWith("cache__"),
);

describe("bootstrapDatabase (fresh install)", () => {
  const db = setupTestDatabase("bootstrap");

  it("seeds a fresh database equal to the empty fixture", async () => {
    const ctx = db.context();
    expect(await bootstrapDatabase(ctx)).toEqual({ seeded: true, defaultLocationCreated: false });
    const repo = createRepository(ctx, { raw: true });
    const native = await ensureDatabase(db.database);
    const sequences = fixtureSequences("empty");
    for (const table of COMPARED_TABLES) {
      const expected = storedRows(tableSnapshot("empty", table));
      const actual = await repo.find(table as TableName);
      expect(strip(actual), table).toEqual(strip(expected));
      expect(await getCounter(native, table), `${table} counter`).toBe(sequences[table] ?? 0);
    }
    const [admin] = await repo.find("users");
    expect(admin?.row_created_timestamp).toBe(ctx.clock.nowLocalString());
    expect(await verifyPassword("admin", admin?.password ?? null)).toBe(true);
    expect(
      await native.collection("_meta").findOne({ _id: BOOTSTRAP_META_ID as never }),
    ).toMatchObject({
      seeded: true,
    });
  });

  it("is idempotent", async () => {
    const ctx = db.context();
    expect(await bootstrapDatabase(ctx)).toEqual({ seeded: false, defaultLocationCreated: false });
    expect(await createRepository(ctx).count("users")).toBe(1);
  });
});

describe("bootstrapDatabase (existing data)", () => {
  const db = setupTestDatabase("bootstrap-existing");

  it("never seeds a database that already has data", async () => {
    const ctx = db.context();
    await createRepository(ctx).insert("quantity_units", { name: "Gram", name_plural: "Grams" });
    expect(await bootstrapDatabase(ctx)).toEqual({ seeded: false, defaultLocationCreated: false });
    expect(await createRepository(ctx).count("users")).toBe(0);
    // the marker stays: emptying the database later does not re-seed it
    await createRepository(ctx).delete("quantity_units", {});
    expect((await bootstrapDatabase(ctx)).seeded).toBe(false);
  });
});

describe("ensureDefaultLocation (8888.php)", () => {
  const db = setupTestDatabase("bootstrap-8888");

  it("does nothing while location tracking is enabled", async () => {
    expect(await ensureDefaultLocation(db.context())).toBe(false);
    expect(await createRepository(db.context()).count("locations")).toBe(0);
  });

  it("creates location 1 'Default' when location tracking is disabled, once", async () => {
    const ctx = db.context({ settings: { FEATURE_FLAG_STOCK_LOCATION_TRACKING: false } });
    expect(await bootstrapDatabase(ctx)).toEqual({ seeded: true, defaultLocationCreated: true });
    const repo = createRepository(ctx, { raw: true });
    expect(strip(await repo.find("locations"))).toEqual([
      { id: 1, name: "Default", description: null, is_freezer: 0, active: 1 },
      { id: 2, name: "Fridge", description: null, is_freezer: 0, active: 1 },
    ]);
    expect(await ensureDefaultLocation(ctx)).toBe(false);
  });
});
