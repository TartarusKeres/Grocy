// Owner WP: P3-01
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError, type RequestContext } from "@/server/contracts";
import { setupTestDatabase } from "@/server/db/testing";

const db = setupTestDatabase("system-info");
let ctx: RequestContext | null = null;
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () =>
    ctx === null ? Promise.reject(new HttpError(401, "Unauthorized")) : Promise.resolve(ctx),
}));

const route = await import("./route");
const GET = (request: Request) => route.GET(request, { params: Promise.resolve({}) });

beforeEach(() => {
  ctx = db.context();
});

const request = (headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/system/info", { headers });

describe("GET /api/system/info", () => {
  it("returns version, runtime and client info with the legacy field names", async () => {
    const res = await GET(request({ "user-agent": "grocy-test/1" }));
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(Object.keys(body)).toEqual([
      "grocy_version",
      "php_version",
      "sqlite_version",
      "db_version",
      "os",
      "client",
    ]);
    expect(body.grocy_version).toEqual({ Version: "4.7.1", ReleaseDate: "2026-09-04" });
    expect(body.php_version).toBe(process.versions.node);
    expect(body.sqlite_version).toMatch(/^\d+\.\d+/);
    expect(body.db_version).toBe(261);
    expect(body.os).toEqual(expect.any(String));
    expect(body.client).toBe("grocy-test/1");
  });

  it("reports an unknown client without a user agent", async () => {
    const body = (await (await GET(request())).json()) as Record<string, unknown>;
    expect(body.client).toBe("unknown");
  });

  it("answers 401 without credentials", async () => {
    ctx = null;
    expect((await GET(request())).status).toBe(401);
  });
});
