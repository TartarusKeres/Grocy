// Owner WP: P8-04b
/**
 * Full security review (P8-04b): JSON bodies may carry objects and arrays (the legacy body filter
 * keeps PHP arrays). SQLite stores only scalars, and an object such as `{"$gt": ""}` must never be
 * stored in a column (where a later filter would read it as a MongoDB operator). Regression guard:
 * the data layer rejects them today. Booking bodies read ids through `is_numeric` ports, which turn
 * such values into null like legacy.
 */
import { describe, expect, it, vi } from "vitest";

import { PERMISSION, type RequestContext } from "@/server/contracts";
import { createRepository } from "@/server/db/repository";

import { setupFixtureDatabase } from "../../helpers";

const fx = setupFixtureDatabase("edge");
const context = (): RequestContext => fx.context({ permissions: Object.values(PERMISSION) });

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(context()),
}));

const list = await import("@/app/api/objects/[entity]/route");
const item = await import("@/app/api/objects/[entity]/[objectId]/route");

function request(method: string, path: string, body: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const NON_SCALARS: readonly [string, unknown][] = [
  ["an operator object", { $gt: "" }],
  ["a plain object", { a: 1 }],
  ["an array", ["x"]],
];

describe("non-scalar JSON values never reach a column", () => {
  it.each(NON_SCALARS)("POST /api/objects/products rejects %s", async (_, value) => {
    const res = await list.POST(request("POST", "/api/objects/products", { name: value }), {
      params: Promise.resolve({ entity: "products" }),
    });
    expect(res.status).toBe(400);
    const stored = await createRepository(context(), { raw: true }).find("products", {});
    expect(stored.every((row) => typeof row.name === "string")).toBe(true);
  });

  it.each(NON_SCALARS)("PUT /api/objects/locations/{id} rejects %s", async (_, value) => {
    const res = await item.PUT(request("PUT", "/api/objects/locations/1", { description: value }), {
      params: Promise.resolve({ entity: "locations", objectId: "1" }),
    });
    expect(res.status).toBe(400);
    const [row] = await createRepository(context(), { raw: true }).find("locations", { id: 1 });
    expect(typeof row?.description === "object" && row.description !== null).toBe(false);
  });
});
