// Owner WP: P1-06
import type { SchemaType } from "mongoose";
import { describe, expect, it } from "vitest";

import { TABLE_SCHEMA, runWithRequestContext, type TableName } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

import { affinityOf, defaultValue } from "../columns";
import { nativeDb } from "../connection";
import { isStubModel } from "../model-for";
import { syncModelIndexes } from "../startup";
import { setupTestDatabase } from "../testing";
import { UNIQUE_CONSTRAINTS } from "../unique-constraints";
import { models } from "./index";

const db = setupTestDatabase("p1_06_models");
const PREFIX = "SQLSTATE[23000]: Integrity constraint violation: 19 ";

const TABLES = [
  "users",
  "sessions",
  "user_permissions",
  "permission_hierarchy",
  "user_settings",
  "recipes",
  "recipes_pos",
  "recipes_nestings",
  "meal_plan",
  "meal_plan_sections",
  "chores",
  "chores_log",
] as const satisfies readonly TableName[];

const DROPPED = [
  "api_keys",
  "batteries",
  "battery_charge_cycles",
  "equipment",
  "task_categories",
  "tasks",
  "userentities",
  "userfield_values",
  "userfields",
  "userobjects",
] as const satisfies readonly TableName[];

const LEGACY_INDEXES: Partial<Record<TableName, string[]>> = {
  chores: ["ix_chores_performance1"],
  chores_log: ["ix_chores_log_performance1"],
  recipes: ["ix_recipes"],
  sessions: ["ix_sessions_performance1"],
};

describe.each(TABLES)("model %s", (table) => {
  const model = models[table];
  const columns = TABLE_SCHEMA[table].filter((c) => !c.primaryKey);

  it("is implemented", () => {
    expect(isStubModel(model)).toBe(false);
  });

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

describe("dropped tables (ADR-011)", () => {
  it.each(DROPPED)("%s stays a stub", (table) => {
    expect(isStubModel(models[table])).toBe(true);
  });
});

describe("constraints", () => {
  it("rejects CHECK violations with the SQLite text", async () => {
    const repo = db.repository({ hooks: () => [] });
    await expect(
      repo.insert("chores", { name: "C1", period_type: "manually", period_interval: 0 }),
    ).rejects.toThrow(`${PREFIX}CHECK constraint failed: period_interval > 0`);
    await expect(
      repo.insert("chores", { name: "C2", period_type: "manually", active: 2 }),
    ).rejects.toThrow("CHECK constraint failed: active IN (0, 1)");
    await expect(repo.insert("chores_log", { chore_id: 1, skipped: 5 })).rejects.toThrow(
      "CHECK constraint failed: skipped IN (0, 1)",
    );
    await expect(repo.insert("meal_plan", { day: "2024-01-01", done: 3 })).rejects.toThrow(
      "CHECK constraint failed: done IN (0, 1)",
    );
    await expect(
      repo.insert("recipes_pos", { recipe_id: 1, product_id: 1, round_up: 9 }),
    ).rejects.toThrow("CHECK constraint failed: round_up IN (0, 1)");
    await expect(
      repo.insert("chores", { name: "C3", period_type: "manually" }),
    ).resolves.toBeTypeOf("number");
  });

  it("stores the legacy defaults on insert", async () => {
    const repo = db.repository({ hooks: () => [] });
    const id = await repo.insert("meal_plan", { day: "2024-01-01" });
    const row = await repo.findById("meal_plan", id);
    expect(row).toMatchObject({
      type: "recipe",
      recipe_servings: 1,
      product_amount: 0,
      done: 0,
      section_id: -1,
    });
    const choreId = await repo.insert("chores", { name: "Defaults", period_type: "daily" });
    expect(await repo.findById("chores", choreId)).toMatchObject({
      period_interval: 1,
      active: 1,
      consume_product_on_execution: 0,
      track_date_only: 0,
      rollover: 0,
    });
  });

  it("enforces UNIQUE (NULL never conflicts) and NOT NULL", async () => {
    const repo = db.repository({ hooks: () => [] });
    await repo.insert("users", { username: "admin", password: "x" });
    await expect(repo.insert("users", { username: "admin", password: "y" })).rejects.toThrow(
      "UNIQUE constraint failed: users.username",
    );
    await expect(repo.insert("users", { username: "Admin", password: "y" })).resolves.toBeTypeOf(
      "number",
    );
    await expect(repo.insert("users", { username: "nopw" } as never)).rejects.toThrow(
      "NOT NULL constraint failed: users.password",
    );
    await repo.insert("user_settings", { user_id: 1, key: "k", value: "1" });
    await expect(repo.insert("user_settings", { user_id: 1, key: "k" })).rejects.toThrow(
      "UNIQUE constraint failed: user_settings.user_id, user_settings.key",
    );
    await expect(repo.insert("user_settings", { user_id: 2, key: "k" })).resolves.toBeTypeOf(
      "number",
    );
    await repo.insert("recipes_nestings", { recipe_id: 1, includes_recipe_id: 2 });
    await expect(
      repo.insert("recipes_nestings", { recipe_id: 1, includes_recipe_id: 2 }),
    ).rejects.toThrow("UNIQUE constraint failed");
    await repo.insert("meal_plan_sections", { name: "" });
    await expect(repo.insert("meal_plan_sections", { name: "" })).rejects.toThrow(
      "UNIQUE constraint failed: meal_plan_sections.name",
    );
  });

  it("backs sessions.token_hash with a partial unique index against direct writes", async () => {
    await syncModelIndexes(db.database);
    const coll = (await nativeDb(db.database)).collection("sessions");
    const base = { user_id: 1, token_type: 1, expires: "2999-12-31 23:59:59" };
    await coll.insertOne({ _id: 901 as never, ...base, token_hash: "abc" });
    await expect(coll.insertOne({ _id: 902 as never, ...base, token_hash: "abc" })).rejects.toThrow(
      /E11000/,
    );
  });
});
