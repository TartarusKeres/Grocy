// Owner WP: P1-07 (shared table for the unit and integration tests; not imported by app code)
import "server-only";

import type { ObjectsQuery, SchemaInfo } from "./types";

export interface TestRow {
  id: number;
  name: string | null;
  amount: number | null;
  ref: number | string | null;
}

export const schema: SchemaInfo = {
  columns: { id: "INTEGER", name: "TEXT", amount: "REAL", ref: "INTEGER" },
};

export const rows: TestRow[] = [
  { id: 1, name: "Apple", amount: 1.5, ref: 5 },
  { id: 2, name: "apple pie", amount: 10, ref: "" },
  { id: 3, name: "Banana_split", amount: 2, ref: null },
  { id: 4, name: "Éclair", amount: null, ref: 7 },
  { id: 5, name: "éclair", amount: 0, ref: 5 },
  { id: 6, name: "null", amount: 10, ref: 12 },
  { id: 7, name: null, amount: 3, ref: 3 },
  { id: 8, name: "100% juice", amount: 25, ref: 5 },
  { id: 9, name: "😀 smile", amount: 4, ref: 9 },
  { id: 10, name: "zeta", amount: 7, ref: 5 },
];

export interface Case {
  title: string;
  query: ObjectsQuery;
  /** Expected ids, in order. */
  ids: number[];
}

const byId = { order: [{ field: "id" }] } as const;

export const cases: Case[] = [
  { title: "no conditions", query: { ...byId }, ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  {
    title: "eq text",
    query: { conditions: [{ field: "name", op: "eq", value: "Apple" }], ...byId },
    ids: [1],
  },
  {
    title: "eq text is case-sensitive",
    query: { conditions: [{ field: "name", op: "eq", value: "apple" }], ...byId },
    ids: [],
  },
  {
    title: "eq numeric from text",
    query: { conditions: [{ field: "amount", op: "eq", value: "10" }], ...byId },
    ids: [2, 6],
  },
  {
    title: "eq numeric 1.50",
    query: { conditions: [{ field: "amount", op: "eq", value: "1.50" }], ...byId },
    ids: [1],
  },
  {
    title: "eq non-numeric text on numeric column",
    query: { conditions: [{ field: "amount", op: "eq", value: "abc" }], ...byId },
    ids: [],
  },
  {
    title: "ne excludes NULL",
    query: { conditions: [{ field: "name", op: "ne", value: "Apple" }], ...byId },
    ids: [2, 3, 4, 5, 6, 8, 9, 10],
  },
  {
    title: "ne numeric keeps ''",
    query: { conditions: [{ field: "ref", op: "ne", value: 5 }], ...byId },
    ids: [2, 4, 6, 7, 9],
  },
  {
    title: "eq null → IS NULL",
    query: { conditions: [{ field: "ref", op: "eq", value: null }], ...byId },
    ids: [3],
  },
  {
    title: "ne null → IS NOT NULL",
    query: { conditions: [{ field: "ref", op: "ne", value: null }], ...byId },
    ids: [1, 2, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    title: "legacy =null adds OR IS NULL",
    query: { conditions: [{ field: "name", op: "eq", value: "null", orNull: true }], ...byId },
    ids: [6, 7],
  },
  {
    title: "legacy !=null matches NULL too (quirk)",
    query: { conditions: [{ field: "name", op: "ne", value: "null", orNull: true }], ...byId },
    ids: [1, 2, 3, 4, 5, 7, 8, 9, 10],
  },
  {
    title: "lt numeric",
    query: { conditions: [{ field: "amount", op: "lt", value: "3" }], ...byId },
    ids: [1, 3, 5],
  },
  {
    title: "lte numeric",
    query: { conditions: [{ field: "amount", op: "lte", value: 3 }], ...byId },
    ids: [1, 3, 5, 7],
  },
  {
    title: "gt numeric: text '' counts as greater",
    query: { conditions: [{ field: "ref", op: "gt", value: "7" }], ...byId },
    ids: [2, 6, 9],
  },
  {
    title: "gte numeric",
    query: { conditions: [{ field: "ref", op: "gte", value: 7 }], ...byId },
    ids: [2, 4, 6, 9],
  },
  {
    title: "lt numeric: text '' never below",
    query: { conditions: [{ field: "ref", op: "lt", value: 100 }], ...byId },
    ids: [1, 4, 5, 6, 7, 8, 9, 10],
  },
  {
    title: "numbers sort below non-numeric text",
    query: { conditions: [{ field: "amount", op: "lt", value: "abc" }], ...byId },
    ids: [1, 2, 3, 5, 6, 7, 8, 9, 10],
  },
  {
    title: "numbers are never above text",
    query: { conditions: [{ field: "amount", op: "gt", value: "abc" }], ...byId },
    ids: [],
  },
  {
    title: "gt text (binary order, NULL excluded)",
    query: { conditions: [{ field: "name", op: "gt", value: "b" }], ...byId },
    ids: [4, 5, 6, 9, 10],
  },
  {
    title: "lt text keeps code point order",
    query: { conditions: [{ field: "name", op: "lt", value: "B" }], ...byId },
    ids: [1, 8],
  },
  {
    title: "in numeric (text values coerced, NULL member ignored)",
    query: { conditions: [{ field: "ref", op: "in", value: ["5", 7, null] }], ...byId },
    ids: [1, 4, 5, 8, 10],
  },
  {
    title: "in text",
    query: { conditions: [{ field: "name", op: "in", value: ["Apple", "zeta", "nope"] }], ...byId },
    ids: [1, 10],
  },
  {
    title: "in empty",
    query: { conditions: [{ field: "name", op: "in", value: [] }], ...byId },
    ids: [],
  },
  {
    title: "like contains, ASCII case-insensitive",
    query: { conditions: [{ field: "name", op: "like", value: "%APPLE%" }], ...byId },
    ids: [1, 2],
  },
  {
    title: "like does not fold non-ASCII",
    query: { conditions: [{ field: "name", op: "like", value: "%éclair%" }], ...byId },
    ids: [5],
  },
  {
    title: "like _ is a single-char wildcard",
    query: { conditions: [{ field: "name", op: "like", value: "banana_split" }], ...byId },
    ids: [3],
  },
  {
    title: "like _ wildcard matches other chars",
    query: { conditions: [{ field: "name", op: "like", value: "%a_a%" }], ...byId },
    ids: [3],
  },
  {
    title: "like anchors without %",
    query: { conditions: [{ field: "name", op: "like", value: "Apple" }], ...byId },
    ids: [1],
  },
  {
    title: "like % literal in data",
    query: { conditions: [{ field: "name", op: "like", value: "100%" }], ...byId },
    ids: [8],
  },
  {
    title: "like emoji",
    query: { conditions: [{ field: "name", op: "like", value: "%😀%" }], ...byId },
    ids: [9],
  },
  {
    title: "like on numeric column casts to text",
    query: { conditions: [{ field: "amount", op: "like", value: "%.5" }], ...byId },
    ids: [1],
  },
  {
    title: "not_like excludes NULL",
    query: { conditions: [{ field: "name", op: "not_like", value: "%apple%" }], ...byId },
    ids: [3, 4, 5, 6, 8, 9, 10],
  },
  {
    title: "regexp (unanchored)",
    query: { conditions: [{ field: "name", op: "regexp", value: "^[Aa]pple" }], ...byId },
    ids: [1, 2],
  },
  {
    title: "regexp matching '' also matches NULL (legacy user function)",
    query: { conditions: [{ field: "name", op: "regexp", value: "^$" }], ...byId },
    ids: [7],
  },
  {
    title: "comparison with null value matches nothing",
    query: { conditions: [{ field: "amount", op: "gt", value: null }], ...byId },
    ids: [],
  },
  {
    title: "conditions are ANDed",
    query: {
      conditions: [
        { field: "ref", op: "eq", value: 5 },
        { field: "amount", op: "gte", value: 2 },
      ],
      ...byId,
    },
    ids: [8, 10],
  },
  {
    title: "order asc puts NULLs first",
    query: { order: [{ field: "amount" }, { field: "id" }] },
    ids: [4, 5, 1, 3, 7, 9, 10, 2, 6, 8],
  },
  {
    title: "order desc puts NULLs last",
    query: { order: [{ field: "amount", direction: "desc" }, { field: "id" }] },
    ids: [8, 2, 6, 10, 9, 7, 3, 1, 5, 4],
  },
  {
    title: "order mixed storage classes (NULL < number < text)",
    query: { order: [{ field: "ref" }, { field: "id" }] },
    ids: [3, 7, 1, 5, 8, 10, 4, 9, 6, 2],
  },
  {
    title: "order text is binary (uppercase first, by code point)",
    query: { order: [{ field: "name" }, { field: "id" }] },
    ids: [7, 8, 1, 3, 2, 6, 10, 4, 5, 9],
  },
  { title: "limit", query: { ...byId, limit: 3 }, ids: [1, 2, 3] },
  { title: "limit + offset", query: { ...byId, limit: 3, offset: 4 }, ids: [5, 6, 7] },
  {
    title: "offset without limit (limit -1)",
    query: { ...byId, limit: -1, offset: 8 },
    ids: [9, 10],
  },
  { title: "offset beyond the end", query: { ...byId, limit: 5, offset: 50 }, ids: [] },
  { title: "limit 0", query: { ...byId, limit: 0 }, ids: [] },
  {
    title: "filter + order + paging",
    query: {
      conditions: [{ field: "amount", op: "gt", value: 1 }],
      order: [{ field: "amount", direction: "desc" }, { field: "id" }],
      limit: 2,
      offset: 1,
    },
    ids: [2, 6],
  },
];
