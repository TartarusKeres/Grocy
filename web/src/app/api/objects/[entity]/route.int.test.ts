// Owner WP: P3-02
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { applyInMemory, fromLegacyAst } from "@/server/query";
import type * as ReadModels from "@/server/readmodels";
import type {
  PermissionName,
  ReadModel,
  RequestContext,
  UserSettingValue,
} from "@/server/contracts";
import { fixtureUserSettings, setupFixtureDatabase } from "../../../../../tests/helpers";

const fx = setupFixtureDatabase("edge");
let permissions: PermissionName[] = ["ADMIN"];
let userSettings: Record<string, UserSettingValue> | undefined;
const context = (): RequestContext =>
  fx.context({ permissions, ...(userSettings ? { userSettings } : {}) });

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(context()),
}));

// The exposed views' read models are other WPs' work: stand in a fake one to test the wiring.
const FAKE_VIEW_ROWS = [
  { id: 1, product_id: 1, amount: 2 },
  { id: 1, product_id: 5, amount: 1 },
  { id: 1, product_id: 8, amount: 3 },
];
vi.mock("@/server/readmodels", async (importOriginal) => {
  const original = await importOriginal<typeof ReadModels>();
  const fake: ReadModel<object> = {
    name: "products_last_purchased",
    columns: ["id", "product_id", "amount"],
    query: (_ctx, options) => {
      let rows: object[] = FAKE_VIEW_ROWS;
      if (options?.query) rows = applyInMemory(rows, fromLegacyAst(options.query));
      if (options?.where) {
        const where = options.where as Record<string, unknown>;
        rows = rows.filter((r) =>
          Object.entries(where).every(([k, v]) => (r as Record<string, unknown>)[k] === v),
        );
      }
      return Promise.resolve(rows);
    },
  };
  return {
    ...original,
    getReadModel: (view: Parameters<typeof original.getReadModel>[0]) =>
      view === "products_last_purchased" ? fake : original.getReadModel(view),
  };
});

const list = await import("./route");
const item = await import("./[objectId]/route");
const userfields = await import("../../userfields/[entity]/[objectId]/route");

type Handler = (
  req: Request,
  ctx: { params: Promise<Record<string, string>> },
) => Promise<Response>;

function call(handler: Handler, path: string, params: Record<string, string>, init?: RequestInit) {
  return handler(new Request(`http://localhost/api/objects/${path}`, init), {
    params: Promise.resolve(params),
  });
}

function json(body: unknown): RequestInit {
  return { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } };
}

const get = (entity: string, query = "") => call(list.GET, `${entity}${query}`, { entity });
const ids = async (res: Response) => ((await res.json()) as { id: number }[]).map((r) => r.id);

beforeEach(() => {
  permissions = [
    "ADMIN",
    "MASTER_DATA_EDIT",
    "SHOPPINGLIST_ITEMS_ADD",
    "SHOPPINGLIST_ITEMS_DELETE",
  ];
});
afterEach(async () => {
  if (writes) await fx.reseed();
  writes = false;
  userSettings = undefined;
});
let writes = false;

describe("GET /api/objects/{entity}", () => {
  it("lists a table in id order, legacy shape, '' as null", async () => {
    const res = await get("products");
    expect(res.status).toBe(200);
    const rows = (await res.json()) as Record<string, unknown>[];
    expect(rows.map((r) => r.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(Object.keys(rows[0]!)[0]).toBe("id");
    expect(rows[0]).toMatchObject({ id: 1, name: "Milk", location_id: 2 });
    expect(rows[0]).not.toHaveProperty("userfields");
    expect(rows.every((r) => Object.values(r).every((v) => v !== ""))).toBe(true);
  });

  it("applies query[], order, limit and offset like legacy", async () => {
    expect(
      await ids(await get("products", "?query[]=name~a&order=name:desc&limit=2&offset=1")),
    ).toEqual([9, 17]);
    expect(
      await ids(await get("products", "?query[]=location_id=4&query[]=min_stock_amount>=1")),
    ).toEqual([5, 6, 8, 20]);
    expect(await ids(await get("locations", "?order=name"))).toEqual([5, 3, 2, 6, 4]);
    expect(await ids(await get("shopping_list", "?query[]=product_id=null"))).toContain(7);
    expect(await ids(await get("products", "?offset=18"))).toEqual([19, 20]);
  });

  it("rejects invalid queries and sort orders (legacy 500)", async () => {
    let res = await get("products", "?query[]=!!!");
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error_message: "Invalid query" });
    res = await get("products", "?order=name:up");
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error_message: "Invalid sort order up" });
  });

  it("serves exposed views through their read model", async () => {
    const res = await get("products_last_purchased", "?query[]=amount>1&order=amount:desc");
    expect(res.status).toBe(200);
    expect(((await res.json()) as { product_id: number }[]).map((r) => r.product_id)).toEqual([
      8, 1,
    ]);
  });

  it("refuses unexposed, dropped and not listable entities", async () => {
    for (const entity of ["users", "batteries", "userfields", "sessions", "nope"]) {
      const res = await get(entity);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error_message: "Entity does not exist or is not exposed",
      });
    }
  });
});

describe("GET /api/objects/{entity}/{objectId}", () => {
  const getOne = (entity: string, objectId: string) =>
    call(item.GET, `${entity}/${objectId}`, { entity, objectId });

  it("returns one row of a table or view", async () => {
    let res = await getOne("locations", "4");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: 4, name: "Pantry" });
    res = await getOne("products_last_purchased", "1");
    expect(await res.json()).toEqual(FAKE_VIEW_ROWS[0]);
  });

  it("answers 404 for a missing object and 400 for an unexposed entity", async () => {
    for (const id of ["999", "abc"]) {
      const res = await getOne("locations", id);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error_message: "Object not found" });
    }
    expect((await getOne("sessions", "1")).status).toBe(400);
  });
});

describe("POST /api/objects/{entity}", () => {
  const post = (entity: string, body: unknown) =>
    call(list.POST, entity, { entity }, { method: "POST", ...json(body) });

  it("creates a row and returns created_object_id", async () => {
    writes = true;
    const res = await post("locations", { name: "Garage", description: null });
    expect(res.status).toBe(200);
    const { created_object_id: id } = (await res.json()) as { created_object_id: number };
    expect(id).toBeGreaterThan(6);
    const row = await call(item.GET, `locations/${id}`, {
      entity: "locations",
      objectId: String(id),
    });
    expect(await row.json()).toMatchObject({ id, name: "Garage", description: null });
  });

  it("answers 400 with the database error", async () => {
    let res = await post("locations", { name: "Pantry" });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error_message: string }).error_message).toMatch(
      /UNIQUE constraint failed: locations\.name/,
    );
    res = await post("locations", { name: "X", nope: 1 });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "table locations has no column named nope" });
  });

  it("checks the per-entity permission first, then exposure", async () => {
    permissions = ["SHOPPINGLIST_ITEMS_ADD"];
    let res = await post("locations", { name: "Y" });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error_message: "Permission missing: MASTER_DATA_EDIT" });
    writes = true;
    res = await post("shopping_list", { product_id: 3, amount: 1 });
    expect(res.status).toBe(200);
    permissions = ["MASTER_DATA_EDIT"];
    res = await post("stock", { product_id: 1 });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Entity does not exist or is not exposed" });
    res = await post("recipes", { name: "R" });
    expect(res.status).toBe(403);
  });

  it("rejects a body that is not JSON", async () => {
    const res = await call(
      list.POST,
      "locations",
      { entity: "locations" },
      { method: "POST", body: "x" },
    );
    expect(res.status).toBe(400);
  });
});

describe("PUT and DELETE /api/objects/{entity}/{objectId}", () => {
  const put = (entity: string, objectId: string, body: unknown) =>
    call(item.PUT, `${entity}/${objectId}`, { entity, objectId }, { method: "PUT", ...json(body) });
  const del = (entity: string, objectId: string) =>
    call(item.DELETE, `${entity}/${objectId}`, { entity, objectId }, { method: "DELETE" });

  it("edits a row (204)", async () => {
    writes = true;
    const res = await put("locations", "6", { name: "New shed" });
    expect(res.status).toBe(204);
    const row = await call(item.GET, "locations/6", { entity: "locations", objectId: "6" });
    expect(await row.json()).toMatchObject({ id: 6, name: "New shed" });
  });

  it("answers 400 Object not found / errors on edit", async () => {
    let res = await put("locations", "999", { name: "Z" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Object not found" });
    res = await put("locations", "6", { name: "Pantry" });
    expect(res.status).toBe(400);
    res = await put("stock_log", "1", { amount: 1 });
    expect(await res.json()).toEqual({ error_message: "Entity does not exist or is not exposed" });
  });

  it("deletes a row (204) and answers 400 for missing rows and not deletable entities", async () => {
    writes = true;
    expect((await del("shopping_list", "1")).status).toBe(204);
    let res = await del("shopping_list", "1");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Object not found" });
    res = await del("stock", "1");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Invalid entity" });
  });

  it("uses SHOPPINGLIST_ITEMS_DELETE for shopping list deletes", async () => {
    permissions = ["SHOPPINGLIST_ITEMS_ADD"];
    const res = await del("shopping_list", "2");
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      error_message: "Permission missing: SHOPPINGLIST_ITEMS_DELETE",
    });
  });
});

describe("/api/userfields (dropped by ADR-011)", () => {
  it("answers 404 like an unknown path", async () => {
    const res = await userfields.GET(new Request("http://localhost/api/userfields/products/1"), {
      params: Promise.resolve({ entity: "products", objectId: "1" }),
    });
    expect(res.status).toBe(404);
  });
});

describe("products auto-add to the shopping list (P2-09)", () => {
  const post = (body: unknown) =>
    call(list.POST, "products", { entity: "products" }, { method: "POST", ...json(body) });
  const put = (objectId: string, body: unknown) =>
    call(
      item.PUT,
      `products/${objectId}`,
      { entity: "products", objectId },
      {
        method: "PUT",
        ...json(body),
      },
    );
  const listItems = async () =>
    ((await (await get("shopping_list")).json()) as Record<string, unknown>[]).map((r) => [
      r.product_id,
      r.amount,
      r.shopping_list_id,
    ]);
  const autoAdd = (on: string, listId: string) => {
    userSettings = {
      ...fixtureUserSettings("edge"),
      shopping_list_auto_add_below_min_stock_amount: on,
      shopping_list_auto_add_below_min_stock_amount_list_id: listId,
    };
  };

  it("adds products below their minimum after a create and an edit", async () => {
    writes = true;
    autoAdd("1", "3");
    const res = await post({
      name: "Auto",
      location_id: 1,
      qu_id_purchase: 2,
      qu_id_stock: 2,
      min_stock_amount: 4,
    });
    expect(res.status).toBe(200);
    const { created_object_id: id } = (await res.json()) as { created_object_id: number };
    expect((await listItems()).at(-1)).toEqual([id, 4, 3]);
    // Raising Salt's minimum (stock 440) puts it on the list as well.
    expect((await put("16", { min_stock_amount: 500 })).status).toBe(204);
    expect((await listItems()).at(-1)).toEqual([16, 60, 3]);
  });

  it("does nothing when the setting is off", async () => {
    writes = true;
    autoAdd("0", "3");
    expect((await put("16", { min_stock_amount: 500 })).status).toBe(204);
    expect((await listItems()).length).toBe(11);
  });

  it("fails like legacy for an unknown list (the write is rolled back)", async () => {
    autoAdd("1", "99");
    const res = await put("16", { min_stock_amount: 500 });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Shopping list does not exist" });
  });
});
