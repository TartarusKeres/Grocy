// Owner WP: P1-04
import { describe, expect, it } from "vitest";

import { TABLE_NAMES, TABLE_SCHEMA } from "@/server/contracts";
import { createFixedClock } from "@/server/contracts/testing";

import {
  affinityOf,
  applyAffinity,
  coerceValues,
  documentToRow,
  isNumericText,
  numberToText,
  parseDefaultSql,
  rowToDocument,
  rowWithDefaults,
} from "../columns";
import { databaseNameFor, databaseNameFromUri } from "../connection";
import { legacyConstraintMessage, mapDriverError, toLegacyError } from "../errors";
import { toMongoFilter, toMongoSort } from "../filters";
import { UNIQUE_CONSTRAINTS } from "../unique-constraints";
import { ConstraintError, ValidationError } from "@/server/contracts";
import { createTestConfig } from "@/server/contracts/testing";

describe("affinity", () => {
  it("follows the SQLite rules", () => {
    expect(affinityOf("INTEGER")).toBe("INTEGER");
    expect(affinityOf("TINYINT")).toBe("INTEGER");
    expect(affinityOf("INT")).toBe("INTEGER");
    expect(affinityOf("TEXT")).toBe("TEXT");
    expect(affinityOf("BLOB")).toBe("BLOB");
    expect(affinityOf("")).toBe("BLOB");
    expect(affinityOf("REAL")).toBe("REAL");
    expect(affinityOf("DECIMAL(15, 2)")).toBe("NUMERIC");
    expect(affinityOf("DATE")).toBe("NUMERIC");
    expect(affinityOf("DATETIME")).toBe("NUMERIC");
  });

  it("converts values like SQLite stores them", () => {
    expect(applyAffinity("5", "INTEGER")).toBe(5);
    expect(applyAffinity(" 2.5 ", "REAL")).toBe(2.5);
    expect(applyAffinity("1e3", "NUMERIC")).toBe(1000);
    expect(applyAffinity("", "INTEGER")).toBe("");
    expect(applyAffinity("abc", "INTEGER")).toBe("abc");
    expect(applyAffinity("2026-01-15", "NUMERIC")).toBe("2026-01-15");
    expect(applyAffinity("0x10", "INTEGER")).toBe("0x10");
    expect(applyAffinity(5, "TEXT")).toBe("5");
    expect(applyAffinity(0.1 + 0.2, "TEXT")).toBe("0.3");
    expect(applyAffinity(true, "INTEGER")).toBe(1);
    expect(applyAffinity(false, "TEXT")).toBe("0");
    expect(applyAffinity(null, "TEXT")).toBeNull();
    expect(applyAffinity(undefined, "TEXT")).toBeNull();
    expect(applyAffinity("7", "BLOB")).toBe("7");
    expect(isNumericText("1.")).toBe(true);
    expect(isNumericText(".5")).toBe(true);
    expect(isNumericText("1e")).toBe(false);
    expect(numberToText(3)).toBe("3");
  });
});

describe("defaults", () => {
  it("parses every DEFAULT clause of the legacy schema", () => {
    for (const table of TABLE_NAMES) {
      for (const col of TABLE_SCHEMA[table]) {
        expect(() => parseDefaultSql(col.defaultSql), `${table}.${col.name}`).not.toThrow();
      }
    }
    expect(parseDefaultSql("(datetime('now', 'localtime'))")).toEqual({ kind: "now" });
    expect(parseDefaultSql("'it''s'")).toEqual({ kind: "value", value: "it's" });
    expect(parseDefaultSql("-1")).toEqual({ kind: "value", value: -1 });
    expect(parseDefaultSql(null)).toEqual({ kind: "none" });
    expect(() => parseDefaultSql("random()")).toThrow();
  });

  it("applies defaults only to omitted columns, in legacy order", () => {
    const clock = createFixedClock("2026-01-15 12:00:00");
    const row = rowWithDefaults(
      "locations",
      coerceValues("locations", { name: "Fridge", description: null }, "insert"),
      clock,
    );
    expect(Object.keys(row)).toEqual(TABLE_SCHEMA.locations.map((c) => c.name));
    expect(row).toMatchObject({
      id: undefined,
      name: "Fridge",
      description: null,
      row_created_timestamp: "2026-01-15 12:00:00",
      is_freezer: 0,
      active: 1,
    });
  });

  it("rejects unknown columns with the SQLite text", () => {
    expect(() => coerceValues("locations", { nope: 1 }, "insert")).toThrow(
      new ValidationError("table locations has no column named nope"),
    );
    expect(() => coerceValues("locations", { nope: 1 }, "update")).toThrow(
      new ValidationError("no such column: nope"),
    );
  });
});

describe("row shape", () => {
  it("maps _id to id first and '' to null on output", () => {
    const doc = rowToDocument("product_groups", { name: "", description: "x" }, 7);
    expect(doc._id).toBe(7);
    expect("id" in doc).toBe(false);
    const row = documentToRow("product_groups", doc, { emptyAsNull: true });
    expect(Object.keys(row)[0]).toBe("id");
    expect(row).toMatchObject({ id: 7, name: null, description: "x" });
    expect(documentToRow("product_groups", doc, { emptyAsNull: false }).name).toBe("");
  });
});

describe("unique constraints", () => {
  it("name existing columns", () => {
    for (const table of TABLE_NAMES) {
      const names = new Set(TABLE_SCHEMA[table].map((c) => c.name));
      for (const columns of UNIQUE_CONSTRAINTS[table]) {
        for (const c of columns) expect(names.has(c), `${table}.${c}`).toBe(true);
      }
    }
  });
});

describe("filters", () => {
  it("maps id to _id and coerces by column affinity", () => {
    expect(
      toMongoFilter("stock", {
        id: "3",
        product_id: { $in: ["1", 2] },
        note: 5,
        $or: [{ amount: { $gt: "1.5" } }, { open: true }],
      }),
    ).toEqual({
      _id: 3,
      product_id: { $in: [1, 2] },
      note: "5",
      $or: [{ amount: { $gt: 1.5 } }, { open: 1 }],
    });
    expect(toMongoFilter("stock", { product_id: null, note: undefined })).toEqual({
      product_id: null,
    });
    expect(() => toMongoFilter("stock", { nope: 1 })).toThrow(ValidationError);
    expect(() => toMongoFilter("stock", { amount: { $regex: "x" } })).toThrow(ValidationError);
  });

  it("sorts with id as the last key", () => {
    expect(toMongoSort("stock", undefined)).toEqual([["_id", 1]]);
    expect(
      toMongoSort("stock", [
        ["best_before_date", "asc"],
        ["amount", "desc"],
      ]),
    ).toEqual([
      ["best_before_date", 1],
      ["amount", -1],
      ["_id", 1],
    ]);
    expect(toMongoSort("stock", [["id", "desc"]])).toEqual([["_id", -1]]);
  });
});

describe("errors", () => {
  it("adds the PDO prefix once", () => {
    const mapped = toLegacyError(new ConstraintError("QU conversion already exists"));
    expect(mapped).toBeInstanceOf(ConstraintError);
    expect((mapped as Error).message).toBe(
      "SQLSTATE[23000]: Integrity constraint violation: 19 QU conversion already exists",
    );
    expect(toLegacyError(mapped)).toBe(mapped);
    expect(legacyConstraintMessage((mapped as Error).message)).toBe((mapped as Error).message);
    const other = new Error("x");
    expect(toLegacyError(other)).toBe(other);
  });

  it("maps duplicate-key errors to the SQLite UNIQUE text", () => {
    const mapped = mapDriverError("user_settings", {
      code: 11000,
      keyPattern: { user_id: 1, key: 1 },
    });
    expect((mapped as Error).message).toBe(
      "UNIQUE constraint failed: user_settings.user_id, user_settings.key",
    );
    expect((mapDriverError("products", { code: 11000 }) as Error).message).toBe(
      "UNIQUE constraint failed: products.id",
    );
  });
});

describe("database names", () => {
  it("reads the URI database and suffixes the locale in demo/prerelease", () => {
    expect(databaseNameFromUri("mongodb://h:27017/grocy?replicaSet=rs0")).toBe("grocy");
    expect(databaseNameFromUri("mongodb://a,b/my%20db")).toBe("my db");
    expect(databaseNameFromUri("mongodb://h:27017/?replicaSet=rs0")).toBeUndefined();
    expect(databaseNameFromUri("mongodb+srv://u:p@h")).toBeUndefined();
    const production = createTestConfig({ MODE: "production" });
    expect(databaseNameFor(production)).toBe("grocy");
    const demo = createTestConfig({ MODE: "demo" });
    expect(databaseNameFor(demo)).toBe("grocy_en");
    expect(databaseNameFor(createTestConfig({ MODE: "prerelease" }), "de")).toBe("grocy_de");
  });
});
