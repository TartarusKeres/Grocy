import { MongoMemoryServer } from "mongodb-memory-server";
// Raw driver on purpose: the repository (P1-04) does not exist yet. Replace with its helper then.
// eslint-disable-next-line @typescript-eslint/no-restricted-imports
import { MongoClient, type Collection } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applyInMemory, toMongo } from "./index";
import { cases, rows, schema } from "./test-cases";

// Both executors must return identical results (P1-07). Raw driver on purpose: the repository
// (P1-04) does not exist yet, and `id` is stored as `id` here.
describe("toMongo ≡ applyInMemory", () => {
  let server: MongoMemoryServer;
  let client: MongoClient;
  let col: Collection<Record<string, unknown>>;

  beforeAll(async () => {
    server = await MongoMemoryServer.create();
    client = await MongoClient.connect(server.getUri());
    col = client.db("p1_07").collection("rows");
    await col.insertMany(rows.map((r) => ({ ...r })));
  });

  afterAll(async () => {
    await client.close();
    await server.stop();
  });

  it.each(cases)("$title", async ({ query, ids }) => {
    const m = toMongo(query, schema);
    let cursor = col.find(m.filter);
    if (m.sort.length) cursor = cursor.sort(m.sort.map(([f, d]) => [f, d] as [string, 1 | -1]));
    if (m.skip) cursor = cursor.skip(m.skip);
    if (m.limit !== undefined) cursor = cursor.limit(m.limit);
    const fromMongo = (await cursor.toArray()).map((r) => r.id);
    expect(fromMongo).toEqual(ids);
    expect(applyInMemory(rows, query, schema).map((r) => r.id)).toEqual(fromMongo);
  });
});
