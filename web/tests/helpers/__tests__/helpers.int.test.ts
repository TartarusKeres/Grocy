// Owner WP: P1-12
import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import type { ReadModel, RequestContext } from "@/server/contracts";
import { nativeDb } from "@/server/db/connection";
import { getCounter } from "@/server/db/counters";
import { createRepository } from "@/server/db/repository";
import { hooks } from "@/server/hooks";
import { getReadModel } from "@/server/readmodels";

import {
  DROPPED_TABLES,
  expectReadModelParity,
  expectTriggerParity,
  fixtureManifest,
  fixtureSequences,
  SEEDED_TABLES,
  setupFixtureDatabase,
  sqliteOracle,
} from "..";

const fx = setupFixtureDatabase("edge");

describe("seedFixture", () => {
  it("loads every non-dropped table with the fixture's row counts", async () => {
    const db = await nativeDb(fx.database);
    const manifest = fixtureManifest("edge");
    for (const table of SEEDED_TABLES) {
      expect(await db.collection(table).countDocuments(), table).toBe(manifest.tables[table]);
    }
    for (const table of DROPPED_TABLES) {
      expect(await db.collection(table).countDocuments(), table).toBe(0);
    }
  });

  it("restores '' from empty_strings and keeps stored types", async () => {
    const db = await nativeDb(fx.database);
    const conversions = await db
      .collection("quantity_unit_conversions")
      .find({ product_id: "" })
      .toArray();
    expect(conversions.map((c) => c._id)).toEqual([11, 12]);
    const setting = await db
      .collection("user_settings")
      .findOne({ user_id: 1, key: "stock_due_soon_days" });
    expect(setting?.value).toBe("7");
  });

  it("sets the counters from sqlite_sequence", async () => {
    const db = await nativeDb(fx.database);
    const sequences = fixtureSequences("edge");
    expect(await getCounter(db, "stock_log")).toBe(sequences.stock_log);
    const id = await createRepository(fx.context()).insert("locations", { name: "Seeded test" });
    expect(id).toBe((sequences.locations ?? 0) + 1);
  });

  it("freezes the clock at the fixture instant and copies storage", () => {
    expect(process.env.GROCY_FAKE_NOW).toBe("2026-01-15 12:00:00");
    const ctx = fx.context();
    expect(ctx.clock.nowLocalString()).toBe("2026-01-15 12:00:00");
    expect(ctx.user?.username).toBe("admin");
    expect(fx.seeded.dataPath).toBeDefined();
    expect(existsSync(path.join(fx.seeded.dataPath ?? "", "storage"))).toBe(true);
  });
});

describe("sqliteOracle", () => {
  it("registers the legacy SQL functions", () => {
    const oracle = sqliteOracle("edge");
    try {
      const [row] = oracle.all(
        "SELECT grocy_user_setting('stock_due_soon_days') AS due, grocy_user_setting('night_mode') AS night, ceil(1.2) AS c, 'abc' REGEXP 'b' AS r",
      );
      expect(row).toEqual({ due: "7", night: "follow-system", c: 2, r: 1 });
    } finally {
      oracle.close();
    }
  });
});

// A hand-written port of `quantity_units_resolved` proves the parity helper end to end: it only
// passes when seeding kept '' apart from NULL (`edge` has two conversions with product_id = '').
const quantityUnitsResolved: ReadModel<object> = {
  name: "quantity_units_resolved",
  columns: ["id", "qu_id", "related_qu_id", "factor"],
  async query(ctx: RequestContext) {
    const repo = createRepository(ctx, { raw: true });
    const units = new Set((await repo.find("quantity_units")).map((u) => u.id));
    return (await repo.find("quantity_unit_conversions"))
      .filter((c) => c.product_id === null && units.has(c.from_qu_id))
      .map((c) => ({ id: -1, qu_id: c.from_qu_id, related_qu_id: c.to_qu_id, factor: c.factor }));
  },
};

describe("expectReadModelParity", () => {
  for (const fixture of ["empty", "demo", "edge"] as const) {
    it(`passes for a correct read model (${fixture})`, async () => {
      await expectReadModelParity("quantity_units_resolved", fixture, {
        model: quantityUnitsResolved,
      });
    });
  }

  it("fails with the missing and unexpected rows", async () => {
    const wrong: ReadModel<object> = {
      ...quantityUnitsResolved,
      query: async (ctx) => (await quantityUnitsResolved.query(ctx)).slice(1),
    };
    await expect(
      expectReadModelParity("quantity_units_resolved", "edge", { model: wrong }),
    ).rejects.toThrow(/expected \(legacy\) but not found \(1\)/);
  });

  it("refuses views of dropped features", async () => {
    await expect(expectReadModelParity("tasks_current", "edge")).rejects.toThrow(/ADR-011/);
  });

  // Sample on a registered read model: a real test once P2 implements it.
  const sample = "quantity_units_resolved";
  if (getReadModel(sample).stub) {
    it.todo(`${sample} parity on edge (read model still a stub)`);
  } else {
    it(`${sample} parity on edge`, async () => {
      await expectReadModelParity(sample, "edge");
    });
  }
});

describe("expectTriggerParity", () => {
  it("passes for writes without triggers", async () => {
    await expectTriggerParity(
      "edge",
      "INSERT INTO locations (name, description) VALUES ('Garage', ''); DELETE FROM locations WHERE id = 2",
      async (repo) => {
        await repo.insert("locations", { name: "Garage", description: "" });
        await repo.delete("locations", { id: 2 });
      },
      ["locations"],
    );
  });

  it("matches legacy constraint errors", async () => {
    const result = await expectTriggerParity(
      "empty",
      "INSERT INTO locations (name) VALUES ('Fridge')",
      (repo) => repo.insert("locations", { name: "Fridge" }),
      ["locations"],
    );
    expect(result.legacyError).toMatch(/UNIQUE constraint failed/);
  });

  it("reports rows that differ", async () => {
    await expect(
      expectTriggerParity(
        "empty",
        "INSERT INTO locations (name) VALUES ('A')",
        (repo) => repo.insert("locations", { name: "B" }),
        ["locations"],
      ),
    ).rejects.toThrow(/locations:/);
  });

  // Sample on a registered hook: a real test once its WP implements it.
  const trigger = "remove_items_from_deleted_shopping_list";
  if (hooks.find((h) => h.name === trigger)?.stub) {
    it.todo(`${trigger} parity on edge (hook still a stub)`);
  } else {
    it(`${trigger} parity on edge`, async () => {
      await expectTriggerParity(
        "edge",
        "DELETE FROM shopping_lists WHERE id = 2",
        (repo) => repo.delete("shopping_lists", { id: 2 }),
        ["shopping_lists", "shopping_list"],
      );
    });
  }
});
