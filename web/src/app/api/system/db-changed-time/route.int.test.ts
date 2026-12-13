// Owner WP: P3-01
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError, type RequestContext } from "@/server/contracts";
import { setupTestDatabase } from "@/server/db/testing";

const db = setupTestDatabase("system-db-changed-time");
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

import { setDbChangedTime } from "@/server/db/changed-time";

describe("GET /api/system/db-changed-time", () => {
  it("returns the database changed time", async () => {
    await setDbChangedTime(db.database, "2026-01-10 08:30:00");
    const res = await GET(new Request("http://localhost/api/system/db-changed-time"));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ changed_time: "2026-01-10 08:30:00" });
  });

  it("answers 401 without credentials", async () => {
    ctx = null;
    expect((await GET(new Request("http://localhost/api/system/db-changed-time"))).status).toBe(
      401,
    );
  });
});
