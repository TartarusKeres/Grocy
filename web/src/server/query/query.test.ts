import { describe, expect, it } from "vitest";

import type { QueryAst } from "@/server/contracts";

import { applyInMemory, fromLegacyAst, parseOrder, toMongo, type ObjectsQuery } from "./index";
import { affinityOf, coerceParam, likeToRegexSource } from "./sqlite-semantics";
import { cases, rows, schema } from "./test-cases";

describe("applyInMemory", () => {
  it.each(cases)("$title", ({ query, ids }) => {
    expect(applyInMemory(rows, query, schema).map((r) => r.id)).toEqual(ids);
  });

  it("does not mutate the input", () => {
    const copy = [...rows];
    applyInMemory(rows, { order: [{ field: "name", direction: "desc" }] }, schema);
    expect(rows).toEqual(copy);
  });

  it("treats missing keys as NULL", () => {
    expect(
      applyInMemory([{ id: 1 }, { id: 2, name: "x" }], {
        conditions: [{ field: "name", op: "eq", value: null }],
      }),
    ).toEqual([{ id: 1 }]);
  });

  it("works without schema (numeric-looking values compare numerically)", () => {
    expect(
      applyInMemory(rows, { conditions: [{ field: "amount", op: "gt", value: "9" }] }).map(
        (r) => r.id,
      ),
    ).toEqual([2, 6, 8]);
  });
});

describe("invalid input", () => {
  it.each<[string, ObjectsQuery, string]>([
    ["bad field", { conditions: [{ field: "a b", op: "eq", value: 1 }] }, "Invalid query"],
    [
      "one-character field (legacy pattern needs 2)",
      { conditions: [{ field: "a", op: "eq", value: 1 }] },
      "Invalid query",
    ],
    ["field injection", { order: [{ field: "id; DROP TABLE x" }] }, "Invalid query"],
    ["unknown column", { conditions: [{ field: "nope", op: "eq", value: 1 }] }, "Invalid query"],
    [
      "order direction",
      { order: [{ field: "id", direction: "up" as "asc" }] },
      "Invalid sort order up",
    ],
    ["fractional limit", { limit: 1.5 }, "Invalid query"],
    [
      "in without array",
      { conditions: [{ field: "id", op: "in", value: 1 as never }] },
      "Invalid query",
    ],
    [
      "array on eq",
      { conditions: [{ field: "id", op: "eq", value: [1] as never }] },
      "Invalid query",
    ],
    ["bad regexp", { conditions: [{ field: "name", op: "regexp", value: "(" }] }, "Invalid query"],
  ])("%s", (_t, query, message) => {
    expect(() => applyInMemory(rows, query, schema)).toThrow(message);
    expect(() => toMongo(query, schema)).toThrow(message);
  });
});

describe("fromLegacyAst / parseOrder", () => {
  const cond = (
    operator: QueryAst["conditions"][number]["operator"],
    value = "x",
    orNull = false,
  ) => ({ field: "name", operator, value, orNull }) as const;

  it("maps every applied operator and wraps LIKE values", () => {
    const q = fromLegacyAst({
      conditions: [
        cond("="),
        cond("!="),
        cond("~"),
        cond("!~"),
        cond("<"),
        cond(">"),
        cond(">="),
        cond("<="),
        cond("§"),
      ],
    });
    expect(q.conditions).toEqual([
      { field: "name", op: "eq", value: "x" },
      { field: "name", op: "ne", value: "x" },
      { field: "name", op: "like", value: "%x%" },
      { field: "name", op: "not_like", value: "%x%" },
      { field: "name", op: "lt", value: "x" },
      { field: "name", op: "gt", value: "x" },
      { field: "name", op: "gte", value: "x" },
      { field: "name", op: "lte", value: "x" },
      { field: "name", op: "regexp", value: "x" },
    ]);
  });

  it("drops the negated forms legacy ignores", () => {
    expect(
      fromLegacyAst({ conditions: [cond("!<"), cond("!>"), cond("!>="), cond("!<="), cond("!§")] })
        .conditions,
    ).toEqual([]);
  });

  it("keeps the null quirk and matches legacy results", () => {
    const q = fromLegacyAst({
      conditions: [cond("!=", "NULL", true)],
      order: { field: "id", direction: undefined },
    });
    expect(applyInMemory(rows, q, schema).map((r) => r.id)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
  });

  it("limit without offset → offset 0; offset without limit → limit -1", () => {
    expect(fromLegacyAst({ conditions: [], limit: 2 })).toMatchObject({ limit: 2, offset: 0 });
    expect(fromLegacyAst({ conditions: [], offset: 3 })).toMatchObject({ limit: -1, offset: 3 });
    expect(fromLegacyAst({ conditions: [] })).not.toHaveProperty("limit");
  });

  it("parseOrder", () => {
    expect(parseOrder("name")).toEqual({ field: "name", direction: undefined });
    expect(parseOrder("name:desc")).toEqual({ field: "name", direction: "desc" });
    expect(parseOrder("name:asc:junk")).toEqual({ field: "name", direction: "asc" });
    expect(() => parseOrder("name:up")).toThrow("Invalid sort order up");
  });
});

describe("toMongo", () => {
  it("empty query", () => {
    expect(toMongo({})).toEqual({ filter: {}, sort: [] });
  });

  it("sort, limit and skip", () => {
    expect(
      toMongo({
        order: [{ field: "amount", direction: "desc" }, { field: "id" }],
        limit: 5,
        offset: 2,
      }),
    ).toEqual({
      filter: {},
      sort: [
        ["amount", -1],
        ["id", 1],
      ],
      limit: 5,
      skip: 2,
    });
    expect(toMongo({ limit: -1, offset: 0 })).toEqual({ filter: {}, sort: [] });
  });

  it("ne uses $nin with null (SQL != excludes NULL)", () => {
    expect(toMongo({ conditions: [{ field: "ref", op: "ne", value: 5 }] }, schema).filter).toEqual({
      $and: [{ ref: { $nin: [5, null] } }],
    });
  });
});

describe("sqlite semantics helpers", () => {
  it("affinity", () => {
    expect([
      affinityOf("INTEGER"),
      affinityOf("TEXT"),
      affinityOf("VARCHAR(10)"),
      affinityOf("DECIMAL(5,2)"),
      affinityOf("DATETIME"),
      affinityOf(""),
    ]).toEqual(["numeric", "text", "text", "numeric", "numeric", "numeric"]);
  });

  it("coerceParam", () => {
    expect(coerceParam(" 1e2 ", "numeric")).toBe(100);
    expect(coerceParam("0x10", "numeric")).toBe("0x10");
    expect(coerceParam("12", "text")).toBe("12");
    expect(coerceParam(12, "text")).toBe("12");
  });

  it("likeToRegexSource", () => {
    const re = new RegExp(likeToRegexSource("a.b%"), "s");
    expect(re.test("A.bcd")).toBe(true);
    expect(re.test("axb")).toBe(false);
  });
});
