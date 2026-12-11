import { describe, expect, it } from "vitest";

import {
  INSTEAD_OF_VIEW_NAMES,
  TABLE_NAMES,
  TABLE_SCHEMA,
  TRIGGER_SCHEMA,
  VIEW_NAMES,
  VIEW_SCHEMA,
} from "./legacy-schema";

describe("generated legacy schema metadata", () => {
  it("has 36 tables, 45 views and 58 triggers", () => {
    expect(TABLE_NAMES).toHaveLength(36);
    expect(VIEW_NAMES).toHaveLength(45);
    expect(TRIGGER_SCHEMA).toHaveLength(58);
    expect(Object.keys(TABLE_SCHEMA).sort()).toEqual([...TABLE_NAMES].sort());
    expect(Object.keys(VIEW_SCHEMA).sort()).toEqual([...VIEW_NAMES].sort());
  });

  it("every table starts with the integer primary key id", () => {
    for (const table of TABLE_NAMES) {
      const [first] = TABLE_SCHEMA[table];
      expect(first, table).toMatchObject({ name: "id", type: "INTEGER", primaryKey: true });
    }
  });

  it("every view has columns", () => {
    for (const view of VIEW_NAMES) {
      expect(VIEW_SCHEMA[view].length, view).toBeGreaterThan(0);
    }
  });

  it("triggers are grouped and numbered 1..n per table/timing/event", () => {
    const groups = new Map<string, number[]>();
    for (const t of TRIGGER_SCHEMA) {
      const key = `${t.table}|${t.timing}|${t.event}`;
      groups.set(key, [...(groups.get(key) ?? []), t.fireOrder]);
    }
    for (const [key, orders] of groups) {
      expect(orders, key).toEqual(orders.map((_, i) => i + 1));
    }
    // A group never reappears after another group started (contiguous).
    const sequence = TRIGGER_SCHEMA.map((t) => `${t.table}|${t.timing}|${t.event}`);
    const firstSeen = sequence.filter((key, i) => sequence.indexOf(key) === i);
    expect(firstSeen).toHaveLength(groups.size);
    expect(sequence.filter((key, i) => i > 0 && sequence[i - 1] !== key)).toHaveLength(
      groups.size - 1,
    );
  });

  it("INSTEAD OF triggers exist only on stock_next_use", () => {
    expect(INSTEAD_OF_VIEW_NAMES).toEqual(["stock_next_use"]);
    for (const t of TRIGGER_SCHEMA.filter((x) => x.timing === "INSTEAD OF")) {
      expect(VIEW_NAMES).toContain(t.table);
    }
  });
});
