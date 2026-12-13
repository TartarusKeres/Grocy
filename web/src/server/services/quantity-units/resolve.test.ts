// Owner WP: P2-03
import Database from "better-sqlite3";
import { describe, expect, it } from "vitest";

import { fixturePath } from "../../../../tests/helpers/fixtures";

import { resolveConversions, type ResolveInput, type StoredValue } from "./resolve";
import { sqliteRealToText } from "./sqlite-real";

/** The legacy view SQL, read from a fixture database. */
function legacyViewSql(): string {
  const db = new Database(fixturePath("edge", "grocy.db"), { readonly: true });
  try {
    const row = db
      .prepare("SELECT sql FROM sqlite_master WHERE name = 'quantity_unit_conversions_resolved'")
      .get() as { sql: string };
    return row.sql;
  } finally {
    db.close();
  }
}

/** Mulberry32: a small deterministic PRNG. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A random conversion graph (cycles, product overrides, `''` products, unknown units). */
function randomGraph(seed: number, viewSql: string) {
  const r = rng(seed);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE quantity_units (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, name_plural TEXT);
    CREATE TABLE products (id INTEGER PRIMARY KEY AUTOINCREMENT, qu_id_stock INT);
    CREATE TABLE quantity_unit_conversions (id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_qu_id INT NOT NULL, to_qu_id INT NOT NULL, factor REAL NOT NULL, product_id INT);
  `);
  db.exec(viewSql);
  const ids = [...Array(14).keys()].map((i) => i + 1).sort(() => r() - 0.5);
  const units = ids.slice(0, 2 + Math.floor(r() * 8));
  for (const id of units) {
    db.prepare("INSERT INTO quantity_units VALUES (?, ?, ?)").run(id, `q${id}`, `q${id}s`);
  }
  const all = [...units, 99];
  const productCount = 1 + Math.floor(r() * 5);
  for (let i = 0; i < productCount; i++) {
    db.prepare("INSERT INTO products (qu_id_stock) VALUES (?)").run(pick(all));
  }
  const pairs = new Set<string>();
  const insert = db.prepare(
    "INSERT INTO quantity_unit_conversions (from_qu_id, to_qu_id, factor, product_id) VALUES (?, ?, ?, ?)",
  );
  const count = Math.floor(r() * 15);
  for (let i = 0; i < count; i++) {
    const from = pick(all);
    const to = pick(all);
    if (from === to && r() < 0.8) continue;
    const product = pick<StoredValue>([null, null, null, "", 1, 2, 3, 6]);
    if (pairs.has(`${from}|${to}|${product}`)) continue;
    const factor = pick([2, 3, 10, 0.5, 1000, 1, 7]);
    pairs.add(`${from}|${to}|${product}`);
    insert.run(from, to, factor, product);
    if (r() < 0.85 && !pairs.has(`${to}|${from}|${product}`)) {
      pairs.add(`${to}|${from}|${product}`);
      insert.run(to, from, 1 / factor, product);
    }
  }
  return db;
}

function inputOf(db: Database.Database): ResolveInput {
  return {
    conversions: db
      .prepare("SELECT from_qu_id, to_qu_id, factor, product_id FROM quantity_unit_conversions")
      .all() as ResolveInput["conversions"],
    products: db.prepare("SELECT id, qu_id_stock FROM products").all() as ResolveInput["products"],
    quantityUnits: db
      .prepare("SELECT id, name, name_plural FROM quantity_units")
      .all() as ResolveInput["quantityUnits"],
  };
}

describe("resolveConversions", () => {
  const viewSql = legacyViewSql();

  it("matches the legacy SQLite view on 400 random graphs (row order, factor and path)", () => {
    for (let seed = 1; seed <= 400; seed++) {
      const db = randomGraph(seed, viewSql);
      try {
        const legacy = db.prepare("SELECT * FROM quantity_unit_conversions_resolved").all();
        expect(resolveConversions(inputOf(db)), `seed ${seed}`).toEqual(legacy);
      } finally {
        db.close();
      }
    }
  });

  it("resolves the demo fixture in well under 200 ms", () => {
    const db = new Database(fixturePath("demo", "grocy.db"), { readonly: true });
    try {
      const input = inputOf(db);
      const start = performance.now();
      const rows = resolveConversions(input);
      expect(performance.now() - start).toBeLessThan(200);
      expect(rows).toHaveLength(59);
    } finally {
      db.close();
    }
  });
});

describe("sqliteRealToText", () => {
  it("renders REALs like SQLite", () => {
    const db = new Database(":memory:");
    try {
      const values = [
        1000,
        0.001,
        1 / 3,
        2 / 3,
        0.1 + 0.2,
        0.1 + 0.7,
        1e-5,
        5e-5,
        1.5e-7,
        1e15,
        1e16,
        1e17,
        1.2345678901234568e20,
        0.0042267570629110525,
        1e-4,
        9.999999999999999e-5,
        -0.5,
        -1234.5,
        100,
        1e300,
        1.1829399999999999,
        236.588,
        0,
        12.680271188733158,
      ];
      for (const v of values) {
        const { t } = db.prepare("SELECT CAST(CAST(? AS REAL) AS TEXT) AS t").get(v) as {
          t: string;
        };
        expect(sqliteRealToText(v), String(v)).toBe(t);
      }
      const r = rng(7);
      const stmt = db.prepare("SELECT CAST(? AS TEXT) AS t");
      for (let i = 0; i < 5000; i++) {
        const v = (r() - 0.3) * 10 ** Math.floor(r() * 44 - 22);
        expect(sqliteRealToText(v), String(v)).toBe((stmt.get(v) as { t: string }).t);
      }
    } finally {
      db.close();
    }
  });
});
