// Owner WP: P1-05
import type { SchemaType } from "mongoose";
import { describe, expect, it } from "vitest";

import { TABLE_SCHEMA, runWithRequestContext, type TableName } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

import { affinityOf, defaultValue } from "../columns";
import { nativeDb } from "../connection";
import { syncModelIndexes } from "../startup";
import { setupTestDatabase } from "../testing";
import { UNIQUE_CONSTRAINTS } from "../unique-constraints";
import { models } from "./index";

const db = setupTestDatabase("p1_05_models");
const PREFIX = "SQLSTATE[23000]: Integrity constraint violation: 19 ";

const TABLES = [
  "locations",
  "shopping_locations",
  "product_groups",
  "quantity_units",
  "quantity_unit_conversions",
  "products",
  "product_barcodes",
  "stock",
  "stock_log",
  "shopping_list",
  "shopping_lists",
  "cache__products_average_price",
  "cache__products_last_purchased",
  "cache__quantity_unit_conversions_resolved",
] as const satisfies readonly TableName[];

const LEGACY_INDEXES: Partial<Record<TableName, string[]>> = {
  products: ["ix_products_performance1", "ix_products_performance2"],
  // + FIX-003's own indexes (no legacy counterpart)
  stock: ["ix_stock_performance1", "ix_stock_stock_id"],
  stock_log: [
    "ix_stock_log_performance1",
    "ix_stock_log_performance2",
    "ix_stock_log_transaction_id",
  ],
  cache__quantity_unit_conversions_resolved: [
    "ix_cache__quantity_unit_conversions_resolved_performance1",
  ],
};

describe.each(TABLES)("model %s", (table) => {
  const model = models[table];
  const columns = TABLE_SCHEMA[table].filter((c) => !c.primaryKey);

  it("maps every legacy column 1:1, in order, with the SQLite affinity and NOT NULL", () => {
    const schemaPaths = model.schema.paths as Record<string, SchemaType>;
    const paths = Object.keys(schemaPaths).filter((p) => p !== "_id");
    expect(paths).toEqual(columns.map((c) => c.name));
    for (const col of columns) {
      const path = schemaPaths[col.name]!;
      const affinity = affinityOf(col.type);
      const text = affinity === "TEXT" || col.type.startsWith("DATE");
      expect(path.instance, col.name).toBe(text ? "String" : "Number");
      expect(Boolean(path.isRequired), col.name).toBe(col.notNull);
    }
  });

  it("applies the SQLite defaults", () => {
    const ctx = createTestRequestContext({});
    const doc = runWithRequestContext(ctx, () => new model({ _id: 1 }));
    for (const col of columns) {
      const expected = defaultValue(col, ctx.clock);
      expect(doc.get(col.name), col.name).toBe(expected);
    }
  });

  it("declares the unique and legacy indexes", async () => {
    await syncModelIndexes(db.database);
    // A collection without declared indexes may not exist yet.
    const indexes = await (
      await nativeDb(db.database)
    )
      .collection(table)
      .indexes()
      .catch(() => []);
    const names = indexes.map((i) => i.name);
    const expected = [
      ...UNIQUE_CONSTRAINTS[table].map((cols) => `ux_${table}_${cols.join("_")}`),
      ...(LEGACY_INDEXES[table] ?? []),
    ];
    expect(names.filter((n) => n !== "_id_").sort()).toEqual(expected.sort());
  });
});

describe("constraints", () => {
  it("rejects CHECK violations with the SQLite text", async () => {
    const repo = db.repository({ hooks: () => [] });
    await expect(
      repo.insert("products", {
        name: "P",
        location_id: 1,
        qu_id_purchase: 1,
        qu_id_stock: 1,
        due_type: 3,
      }),
    ).rejects.toThrow(`${PREFIX}CHECK constraint failed: due_type IN (1, 2)`);
    await expect(
      repo.insert("stock", { product_id: 1, amount: 1, stock_id: "x", open: 2 }),
    ).rejects.toThrow("CHECK constraint failed: open IN (0, 1)");
    await expect(repo.insert("shopping_lists", { name: "" })).resolves.toBeTypeOf("number");
  });

  it("enforces UNIQUE (NULL never conflicts) and NOT NULL", async () => {
    const repo = db.repository({ hooks: () => [] });
    await repo.insert("quantity_units", { name: "Pack" });
    await expect(repo.insert("quantity_units", { name: "Pack" })).rejects.toThrow(
      "UNIQUE constraint failed: quantity_units.name",
    );
    await expect(repo.insert("quantity_units", { name: "pack" })).resolves.toBeTypeOf("number");
    await expect(repo.insert("locations", {} as never)).rejects.toThrow(
      "NOT NULL constraint failed: locations.name",
    );
    await repo.insert("cache__products_average_price", { product_id: null, price: 1 });
    await repo.insert("cache__products_average_price", { product_id: null, price: 2 });
    await repo.insert("cache__products_average_price", { product_id: 7, price: 2 });
    await expect(
      repo.insert("cache__products_average_price", { product_id: 7, price: 3 }),
    ).rejects.toThrow("UNIQUE constraint failed: cache__products_average_price.product_id");
  });

  it("backs UNIQUE with partial unique indexes against direct writes", async () => {
    await syncModelIndexes(db.database);
    const coll = (await nativeDb(db.database)).collection("product_barcodes");
    await coll.insertOne({ _id: 901 as never, product_id: 1, barcode: "123" });
    await expect(
      coll.insertOne({ _id: 902 as never, product_id: 1, barcode: "123" }),
    ).rejects.toThrow(/E11000/);
    const avg = (await nativeDb(db.database)).collection("cache__products_last_purchased");
    await avg.insertOne({ _id: 901 as never, product_id: null });
    await expect(avg.insertOne({ _id: 902 as never, product_id: null })).resolves.toBeDefined();
    await avg.insertOne({ _id: 903 as never, product_id: "" });
    await expect(avg.insertOne({ _id: 904 as never, product_id: "" })).rejects.toThrow(/E11000/);
  });
});
