import { describe, expect, it } from "vitest";

import { GrocyError, HttpError, getRequestContext, type RequestContext } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

import { CACHE_CONTROL_CACHED, apiResponse, emptyResponse, fileResponse } from "./responses";
import { apiRoute, createApiRoute, notFoundRoute } from "./route";

const ctx = createTestRequestContext({ permissions: ["STOCK"] });
const devCtx: RequestContext = { ...ctx, mode: "dev" };
const route = createApiRoute({ resolveContext: () => Promise.resolve(ctx) });

const next = (params: Record<string, string | string[]> = {}) => ({
  params: Promise.resolve(params),
});

const json = (body: unknown, contentType = "application/json") =>
  new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

/** A demo of `/api/system/time` through the whole stack. */
const systemTime = route({
  GET: {
    handler: ({ ctx: c, searchParams }) =>
      Promise.resolve(
        apiResponse({
          time_local: c.clock.nowLocalString(),
          offset: Number(searchParams.get("offset") ?? 0),
          same_context: getRequestContext() === c,
        }),
      ),
  },
});

describe("apiRoute", () => {
  it("runs a handler with context, query and JSON response", async () => {
    const res = await systemTime.GET(
      new Request("http://localhost/api/system/time?offset=5"),
      next(),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(await res.json()).toEqual({
      time_local: "2026-01-15 12:00:00",
      offset: 5,
      same_context: true,
    });
  });

  it("always exports OPTIONS answering 200 with an empty body and no CORS headers", async () => {
    const res = await systemTime.OPTIONS(new Request("http://localhost/api/system/time"), next());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
    expect(Object.keys(systemTime).sort()).toEqual(["GET", "OPTIONS"]);
  });

  it("passes decoded params, joining catch-all segments", async () => {
    const r = route({
      GET: { handler: ({ params }) => Promise.resolve(apiResponse(params)) },
    });
    const res = await r.GET(
      new Request("http://localhost/api/x"),
      next({ entity: "products", path: ["a", "b"] }),
    );
    expect(await res.json()).toEqual({ entity: "products", path: "a/b" });
  });

  it("accepts a context whose params resolve to undefined (non-dynamic routes, Next 16.5)", async () => {
    const r = route({
      POST: { handler: ({ params }) => Promise.resolve(apiResponse(params)) },
    });
    const res = await r.POST(new Request("http://localhost/api/x", { method: "POST" }), {
      params: Promise.resolve(undefined as never),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({});
  });

  it("answers 403 when the static permission is missing", async () => {
    const r = route({
      DELETE: { permission: "ADMIN", handler: () => Promise.resolve(emptyResponse()) },
    });
    const res = await r.DELETE(new Request("http://localhost/api/x", { method: "DELETE" }), next());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error_message: "Permission missing: ADMIN" });
  });

  it("runs the handler when the permission is present", async () => {
    const r = route({
      PUT: { permission: "STOCK", handler: () => Promise.resolve(emptyResponse()) },
    });
    const res = await r.PUT(new Request("http://localhost/api/x", { method: "PUT" }), next());
    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("maps HttpError to its status and anything else to 500", async () => {
    const r = route({
      GET: { handler: () => Promise.reject(new HttpError(418, "teapot")) },
      POST: { handler: () => Promise.reject(new GrocyError("Product does not exist")) },
    });
    const teapot = await r.GET(new Request("http://localhost/api/x"), next());
    expect(teapot.status).toBe(418);
    expect(await teapot.json()).toEqual({ error_message: "teapot" });
    const domain = await r.POST(new Request("http://localhost/api/x", { method: "POST" }), next());
    expect(domain.status).toBe(500);
    expect(await domain.json()).toEqual({ error_message: "Product does not exist" });
  });

  it("adds error_details only in dev mode", async () => {
    const dev = createApiRoute({ resolveContext: () => Promise.resolve(devCtx) })({
      GET: { handler: () => Promise.reject(new Error("boom")) },
    });
    const body = (await (await dev.GET(new Request("http://localhost/api/x"), next())).json()) as {
      error_details?: { stack_trace: string };
    };
    expect(body.error_details?.stack_trace).toContain("boom");
  });

  it("answers the resolver's error (401) without calling the handler", async () => {
    let called = false;
    const r = createApiRoute({
      resolveContext: () => Promise.reject(new HttpError(401, "Unauthorized")),
    })({
      GET: {
        handler: () => {
          called = true;
          return Promise.resolve(emptyResponse());
        },
      },
    });
    const res = await r.GET(new Request("http://localhost/api/x"), next());
    expect(res.status).toBe(401);
    expect(called).toBe(false);
  });

  it("passes the auth mode to the resolver", async () => {
    const modes: string[] = [];
    const r = createApiRoute({
      resolveContext: (_req, auth) => {
        modes.push(auth);
        return Promise.resolve(ctx);
      },
    })({
      GET: { handler: () => Promise.resolve(emptyResponse()) },
      POST: { auth: "public", handler: () => Promise.resolve(emptyResponse()) },
    });
    await r.GET(new Request("http://localhost/api/x"), next());
    await r.POST(new Request("http://localhost/api/x", { method: "POST" }), next());
    expect(modes).toEqual(["default", "public"]);
  });

  it("answers 401 without credentials (P1-09 authentication)", async () => {
    const r = apiRoute({ GET: { handler: () => Promise.resolve(emptyResponse()) } });
    const res = await r.GET(new Request("http://localhost/api/x"), next());
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error_message: "Unauthorized" });
  });
});

describe("body()", () => {
  const echo = route({
    POST: {
      handler: async ({ body }) => {
        const first = await body();
        const second = await body();
        return apiResponse({ first, same: first === second });
      },
    },
  });

  it("parses and filters the JSON object, once", async () => {
    const res = await echo.POST(
      json({
        name: "<b>Milk</b><script>x</script> &amp; more",
        note: null,
        active: true,
        amount: 1.5,
      }),
      next(),
    );
    expect(await res.json()).toEqual({
      first: { name: "<b>Milk</b> & more", note: "", active: true, amount: 1.5 },
      same: true,
    });
  });

  it("accepts a charset parameter", async () => {
    const res = await echo.POST(json({ a: "b" }, "application/json; charset=utf-8"), next());
    expect(res.status).toBe(200);
  });

  it.each([
    ["a wrong Content-Type", json({ a: 1 }, "text/plain"), "Bad Content-Type"],
    ["invalid JSON", json("{nope"), "Invalid JSON in request body"],
    ["an array", json([1, 2]), "The request body must be a JSON object"],
    ["null", json("null"), "The request body must be a JSON object"],
  ])("answers 400 for %s", async (_name, request, message) => {
    const res = await echo.POST(request, next());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: message });
  });
});

describe("response helpers", () => {
  it("apiResponse adds the legacy cache header on request", () => {
    expect(apiResponse([], { cache: true }).headers.get("Cache-Control")).toBe(
      CACHE_CONTROL_CACHED,
    );
    expect(apiResponse([]).headers.get("Cache-Control")).toBeNull();
  });

  it("fileResponse sets type and disposition", async () => {
    const res = fileResponse(new Uint8Array([1, 2]), {
      contentType: "image/png",
      fileName: "Käse.png",
      disposition: "attachment",
    });
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("Content-Disposition")).toBe(
      "attachment; filename=\"K_se.png\"; filename*=UTF-8''K%C3%A4se.png",
    );
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
  });
});

describe("notFoundRoute", () => {
  it("answers 404 JSON for every method", async () => {
    const handlers = notFoundRoute();
    for (const method of ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"] as const) {
      const res = await handlers[method](
        new Request("http://localhost/api/nope", { method }),
        next(),
      );
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error_message: "Not found" });
    }
  });
});

describe("cross-origin write guard (FIX-006)", () => {
  let resolved = 0;
  let handled = 0;
  const guarded = createApiRoute({
    resolveContext: () => {
      resolved += 1;
      return Promise.resolve(ctx);
    },
  })({
    GET: { handler: () => Promise.resolve(apiResponse({ ok: true })) },
    POST: {
      handler: () => {
        handled += 1;
        return Promise.resolve(emptyResponse());
      },
    },
    DELETE: { handler: () => Promise.resolve(emptyResponse()) },
  });

  const call = (method: "GET" | "POST" | "DELETE", headers: Record<string, string>) =>
    guarded[method](
      new Request("http://grocy.home/api/stock/transactions/x/undo", { method, headers }),
      next(),
    );

  it.each([
    ["same-site sibling", { "Sec-Fetch-Site": "same-site" }],
    ["cross-site", { "Sec-Fetch-Site": "cross-site" }],
    ["mismatched Origin", { Origin: "http://other.home", Host: "grocy.home" }],
  ])("rejects a body-less POST from a %s before authentication", async (_name, headers) => {
    resolved = 0;
    handled = 0;
    const res = await call("POST", headers);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error_message: "Cross-origin request blocked" });
    expect(resolved).toBe(0);
    expect(handled).toBe(0);
  });

  it("rejects DELETE too", async () => {
    expect((await call("DELETE", { "Sec-Fetch-Site": "same-site" })).status).toBe(403);
  });

  it.each([
    ["same-origin", { "Sec-Fetch-Site": "same-origin" }],
    ["matching Origin", { Origin: "http://grocy.home", Host: "grocy.home" }],
    ["no headers", {}],
  ])("lets a %s POST through", async (_name, headers) => {
    handled = 0;
    const res = await call("POST", headers);
    expect(res.status).toBe(204);
    expect(handled).toBe(1);
  });

  it("leaves GET unchanged", async () => {
    const res = await call("GET", { "Sec-Fetch-Site": "cross-site" });
    expect(res.status).toBe(200);
  });

  it("leaves OPTIONS unchanged", async () => {
    const res = await guarded.OPTIONS(
      new Request("http://grocy.home/api/x", {
        method: "OPTIONS",
        headers: { "Sec-Fetch-Site": "cross-site" },
      }),
      next(),
    );
    expect(res.status).toBe(200);
  });
});
