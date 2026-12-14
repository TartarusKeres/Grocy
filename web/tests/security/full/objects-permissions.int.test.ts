// Owner WP: P8-04b
/**
 * Full security review (P8-04b): `/api/objects/{entity}` checks the permission of
 * `GenericEntityApiController` for EVERY exposed entity (P8-04a checked five), with only that one
 * permission held (no other permission may stand in for it), and never serves the tables that hold
 * secrets (users, sessions, API keys, permissions, settings).
 */
import { describe, expect, it, vi } from "vitest";

import {
  EXPOSED_ENTITIES,
  canDeleteEntity,
  canEditEntity,
  canListEntity,
} from "@/server/api/exposure";
import { PERMISSION, type PermissionName, type RequestContext } from "@/server/contracts";
import { writePermission } from "@/server/objects";

import { setupFixtureDatabase } from "../../helpers";

const fx = setupFixtureDatabase("edge");
let permissions: PermissionName[] = [];
const context = (): RequestContext => fx.context({ permissions });

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(context()),
}));

const list = await import("@/app/api/objects/[entity]/route");
const item = await import("@/app/api/objects/[entity]/[objectId]/route");

type Call = () => Promise<Response>;

function call(method: "GET" | "POST" | "PUT" | "DELETE", entity: string, objectId?: string): Call {
  const path = `/api/objects/${entity}${objectId === undefined ? "" : `/${objectId}`}`;
  const withBody = method === "POST" || method === "PUT";
  const request = () =>
    new Request(`http://localhost${path}`, {
      method,
      ...(withBody ? { headers: { "Content-Type": "application/json" }, body: "{}" } : {}),
    });
  const params = Promise.resolve(objectId === undefined ? { entity } : { entity, objectId });
  if (objectId === undefined) {
    return () => (method === "GET" ? list.GET : list.POST)(request(), { params });
  }
  const handler = { GET: item.GET, PUT: item.PUT, DELETE: item.DELETE, POST: undefined }[method]!;
  return () => handler(request(), { params });
}

/** Writes per action: [label, entity filter, call]. */
const WRITES = [
  ["POST", "add", canEditEntity, (e: string) => call("POST", e)],
  ["PUT", "edit", canEditEntity, (e: string) => call("PUT", e, "999999")],
  ["DELETE", "delete", canDeleteEntity, (e: string) => call("DELETE", e, "999999")],
] as const;

const cases = WRITES.flatMap(([method, action, allowed, make]) =>
  EXPOSED_ENTITIES.filter((entity) => allowed(entity)).map(
    (entity) => [`${method} ${entity}`, entity, action, make(entity)] as const,
  ),
);

describe("/api/objects write permissions, every exposed entity", () => {
  it("covers every editable and deletable entity", () => {
    expect(cases.length).toBeGreaterThan(30);
  });

  it.each(cases)("%s needs exactly its legacy permission", async (_, entity, action, run) => {
    const needed = writePermission(entity, action);
    expect(needed, `${entity} ${action} has a permission`).not.toBeNull();
    permissions = [];
    expect((await run()).status).toBe(403);
    // Every other permission together must not stand in for the needed one.
    permissions = Object.values(PERMISSION).filter((p) => p !== needed);
    expect((await run()).status).toBe(403);
    permissions = [needed!];
    const allowed = await run();
    expect(allowed.status).not.toBe(403);
    expect(allowed.status).not.toBe(401);
  });

  it("refuses writes to entities that are not editable/deletable, whatever the permissions", async () => {
    permissions = Object.values(PERMISSION);
    for (const entity of EXPOSED_ENTITIES.filter((e) => !canEditEntity(e))) {
      expect((await call("POST", entity)()).status, `POST ${entity}`).toBe(400);
    }
    for (const entity of EXPOSED_ENTITIES.filter((e) => !canDeleteEntity(e))) {
      expect((await call("DELETE", entity, "1")()).status, `DELETE ${entity}`).toBe(400);
    }
  });
});

describe("/api/objects never serves secrets", () => {
  const SECRET_TABLES = ["users", "sessions", "api_keys", "user_permissions", "user_settings"];

  it.each(SECRET_TABLES)("GET %s is refused, even for an admin", async (entity) => {
    permissions = Object.values(PERMISSION);
    for (const run of [call("GET", entity), call("GET", entity, "1")]) {
      const res = await run();
      expect(res.status).toBe(400);
      expect(await res.text()).not.toMatch(/argon2|password|token/i);
    }
  });

  it("lists every listable entity without leaking password hashes or session tokens", async () => {
    permissions = [];
    for (const entity of EXPOSED_ENTITIES.filter((e) => canListEntity(e))) {
      const res = await call("GET", entity)();
      expect([200, 501], `GET ${entity}`).toContain(res.status);
      const text = await res.text();
      expect(text, entity).not.toMatch(/\$argon2|"password"|"token"/);
    }
  });
});
