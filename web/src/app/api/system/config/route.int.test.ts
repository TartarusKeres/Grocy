// Owner WP: P3-01
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HttpError, type RequestContext } from "@/server/contracts";
import { setupTestDatabase } from "@/server/db/testing";

const db = setupTestDatabase("system-config");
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

const request = () => new Request("http://localhost/api/system/config");

describe("GET /api/system/config", () => {
  it("returns the settings without hidden ones, plus LOCALE", async () => {
    const res = await GET(request());
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.CURRENCY).toBe(ctx!.config.settings.CURRENCY);
    expect(body.FEATURE_FLAG_STOCK).toBe(true);
    expect(body.DEFAULT_PERMISSIONS).toEqual(["ADMIN"]);
    expect(body.LOCALE).toBe("en");
    for (const hidden of ["LDAP_BIND_PW", "REVERSE_PROXY_AUTH_HEADER", "DATAPATH", "USER_ID"]) {
      expect(body).not.toHaveProperty(hidden);
    }
    expect(body).not.toHaveProperty("EXTERNALLY_MANAGED_AUTHENTICATION");
  });

  it("flags externally managed authentication with the reverse-proxy provider", async () => {
    ctx = db.context({
      settings: { AUTH_CLASS: "reverse-proxy" },
    });
    const body = (await (await GET(request())).json()) as Record<string, unknown>;
    expect(body.EXTERNALLY_MANAGED_AUTHENTICATION).toBe(true);
  });

  it("answers 401 without credentials", async () => {
    ctx = null;
    expect((await GET(request())).status).toBe(401);
  });
});
