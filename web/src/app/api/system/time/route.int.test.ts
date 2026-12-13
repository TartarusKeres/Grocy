// Owner WP: P3-01
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError, type RequestContext } from "@/server/contracts";
import { setupTestDatabase } from "@/server/db/testing";

const db = setupTestDatabase("system-time");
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

const request = (query = "") => new Request(`http://localhost/api/system/time${query}`);

describe("GET /api/system/time", () => {
  it("returns the clock time (fixture instant)", async () => {
    const res = await GET(request());
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(Object.keys(body)).toEqual([
      "timezone",
      "time_local",
      "time_local_sqlite3",
      "time_utc",
      "timestamp",
      "offset",
    ]);
    const now = ctx!.clock.now();
    expect(body.timestamp).toBe(Math.floor(now.getTime() / 1000));
    expect(body.time_local).toBe(ctx!.clock.nowLocalString());
    expect(body.time_local_sqlite3).toBe(body.time_local);
    expect(body.offset).toBe(0);
  });

  it("applies the offset", async () => {
    const base = (await (await GET(request())).json()) as { timestamp: number };
    const body = (await (await GET(request("?offset=-3600"))).json()) as Record<string, unknown>;
    expect(body.timestamp).toBe(base.timestamp - 3600);
    expect(body.offset).toBe(-3600);
  });

  it("rejects a non-integer offset with the legacy message", async () => {
    const res = await GET(request("?offset=1.5"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error_message: 'Query parameter "offset" is not a valid integer',
    });
  });

  it("answers 401 without credentials", async () => {
    ctx = null;
    expect((await GET(request())).status).toBe(401);
  });
});
