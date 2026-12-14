// Owner WP: P8-04a
/**
 * Security smoke check of the API (P8-04a): every route file under `src/app/api` is listed in
 * `reference/api-endpoints.md`, and every operation there
 *   1. answers 401 without a session (real P1-09 resolver: no cookie, and a forged cookie),
 *   2. answers 403 for an authenticated user without the permission the reference lists,
 *   3. does not answer 401/403 once the user holds every permission (the 403 is the permission).
 * Dropped (ADR-011) and not-yet-migrated stub routes must not answer 2xx.
 */
import { readFileSync } from "node:fs";

import { beforeAll, describe, expect, it, vi } from "vitest";

import { createApiContextResolver } from "@/server/auth/api-context";
import { SESSION_TOKEN_COOKIE_NAME_ACCESS } from "@/server/auth/constants";
import {
  PERMISSION,
  type ApiAuthMode,
  type NextRouteContext,
  type RequestContext,
  type RouteHandler,
} from "@/server/contracts";

import { setupFixtureDatabase } from "../../helpers";

type Resolver = (request: Request, auth: ApiAuthMode) => Promise<RequestContext>;
const auth = vi.hoisted(() => ({
  resolve: undefined as unknown as (request: Request, mode: string) => Promise<unknown>,
  modes: new Map<string, string>(),
}));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: (request: Request, mode: string) => {
    auth.modes.set(`${request.method} ${new URL(request.url).pathname}`, mode);
    return auth.resolve(request, mode);
  },
}));

const fx = setupFixtureDatabase("edge");

const REPO_ROOT = new URL("../../../../", import.meta.url);
const ROUTE_MODULES = import.meta.glob<Record<string, RouteHandler | undefined>>(
  "../../../src/app/api/**/route.ts",
);
const ROUTE_SOURCES = import.meta.glob<string>("../../../src/app/api/**/route.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});
const routeKey = (file: string) => `../../../src/app/${file}`;

/** Routes outside the reference, with the reason they need no authentication. */
const UNLISTED_ROUTES: Record<string, string> = {
  "api/[...notFound]/route.ts": "fallback: 404 for every unknown /api path, no data",
};

/**
 * Operations the reference lists without a permission whose new implementation checks one after
 * resolving the request (decision p3-05-stock-booking-api: by-barcode bookings answer 403).
 */
const EXTRA_PERMISSION_CHECKS: Record<string, string> = {
  "POST /api/stock/products/by-barcode/{barcode}/add": PERMISSION.STOCK_PURCHASE,
  "POST /api/stock/products/by-barcode/{barcode}/consume": PERMISSION.STOCK_CONSUME,
  "POST /api/stock/products/by-barcode/{barcode}/transfer": PERMISSION.STOCK_TRANSFER,
  "POST /api/stock/products/by-barcode/{barcode}/inventory": PERMISSION.STOCK_INVENTORY,
  "POST /api/stock/products/by-barcode/{barcode}/open": PERMISSION.STOCK_OPEN,
};

/** `/api/objects` writes: the permission depends on the entity (writePermission, P3-02). */
const OBJECT_ENTITIES = ["products", "shopping_list", "recipes", "meal_plan", "locations"];

interface Operation {
  readonly method: "GET" | "POST" | "PUT" | "DELETE";
  readonly path: string;
  readonly permissions: readonly string[];
  readonly file: string;
}

function readReference(): Operation[] {
  const text = readFileSync(
    new URL("migration-plan/reference/api-endpoints.md", REPO_ROOT),
    "utf8",
  );
  const operations: Operation[] = [];
  for (const line of text.split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim());
    if (!/^(GET|POST|PUT|DELETE)$/.test(cells[1] ?? "")) continue;
    operations.push({
      method: cells[1] as Operation["method"],
      path: cells[2]!.replaceAll("`", ""),
      permissions: cells[4] === "—" ? [] : cells[4]!.split(",").map((p) => p.trim()),
      file: cells[5]!.replaceAll("`", ""),
    });
  }
  return operations;
}

const OPERATIONS = readReference();
const isInactive = (file: string) =>
  /stubApiRoute\(|Dropped by ADR-011/.test(ROUTE_SOURCES[routeKey(file)] ?? "");
const ACTIVE = OPERATIONS.filter((op) => !isInactive(op.file));
const INACTIVE = OPERATIONS.filter((op) => isInactive(op.file));

/** Path parameter values that exist in `edge` where a check needs them, else unknown ids. */
const PARAM_VALUES: Record<string, string> = {
  entity: "products",
  barcode: "flour-1kg",
  settingKey: "night_mode",
  group: "productpictures",
  fileName: "eHl6LnBuZw==",
};

function paramsOf(file: string, overrides: Record<string, string> = {}): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [, name] of file.matchAll(/\[(?:\.\.\.)?([^\]]+)\]/g)) {
    params[name!] = overrides[name!] ?? PARAM_VALUES[name!] ?? "999999";
  }
  return params;
}

async function call(
  op: Operation,
  options: { params?: Record<string, string>; cookie?: string } = {},
): Promise<Response> {
  const routeModule = await ROUTE_MODULES[routeKey(op.file)]!();
  const handler = routeModule[op.method];
  expect(handler, `${op.method} exported by ${op.file}`).toBeTypeOf("function");
  const params = paramsOf(op.file, options.params);
  const path = op.path.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const key = Object.keys(params).find((k) => name === k || name.startsWith(k)) ?? name;
    return encodeURIComponent(params[key] ?? "999999");
  });
  const headers = new Headers();
  if (options.cookie) headers.set("cookie", options.cookie);
  const withBody = op.method === "POST" || op.method === "PUT";
  if (withBody) headers.set("Content-Type", "application/json");
  const context: NextRouteContext = { params: Promise.resolve(params) };
  return handler!(
    new Request(`http://localhost${path}`, {
      method: op.method,
      headers,
      ...(withBody ? { body: "{}" } : {}),
    }),
    context,
  );
}

const label = (op: Operation) => `${op.method} ${op.path}`;
const asUser = (permissions: Iterable<string>) => {
  const ctx = fx.context({ permissions: [...permissions] as never });
  auth.resolve = () => Promise.resolve(ctx);
};

describe("API route inventory", () => {
  it("lists every route file in reference/api-endpoints.md", () => {
    const listed = new Set(OPERATIONS.map((op) => routeKey(op.file)));
    const unlisted = Object.keys(ROUTE_SOURCES).filter(
      (key) => !listed.has(key) && !(key.replace("../../../src/app/", "") in UNLISTED_ROUTES),
    );
    expect(unlisted).toEqual([]);
    expect(ACTIVE.length).toBeGreaterThan(50);
  });

  it("uses apiRoute() (or a stub/dropped/fallback handler) in every route file", () => {
    const raw = Object.entries(ROUTE_SOURCES).filter(
      ([, source]) =>
        !/\bapiRoute[<(]|stubApiRoute\(|notFoundRoute\(|bookingBy\w+Route\(/.test(source),
    );
    expect(raw.map(([key]) => key)).toEqual([]);
  });

  it("declares no public (unauthenticated) API operation", () => {
    const publicRoutes = Object.entries(ROUTE_SOURCES).filter(([, source]) =>
      /auth:\s*["']public["']/.test(source),
    );
    expect(publicRoutes.map(([key]) => key)).toEqual([]);
  });
});

describe("unauthenticated requests (real session resolver)", () => {
  beforeAll(() => {
    const real: Resolver = createApiContextResolver({
      database: fx.database,
      writeCookies: () => Promise.resolve(),
    });
    auth.resolve = real as typeof auth.resolve;
  });

  it.each(ACTIVE.map((op) => [label(op), op] as const))("%s answers 401", async (_, op) => {
    expect((await call(op)).status).toBe(401);
    const forged = `${SESSION_TOKEN_COOKIE_NAME_ACCESS}=${"0".repeat(64)}`;
    expect((await call(op, { cookie: forged })).status).toBe(401);
  });

  it.each(INACTIVE.map((op) => [label(op), op] as const))(
    "%s (stub or dropped) serves nothing",
    async (_, op) => {
      expect([404, 501]).toContain((await call(op)).status);
    },
  );
});

describe("permissions", () => {
  const guarded = ACTIVE.filter(
    (op) => op.permissions.length > 0 || EXTRA_PERMISSION_CHECKS[label(op)] !== undefined,
  );

  it("covers every operation the reference marks with a permission", () => {
    const missing = OPERATIONS.filter((op) => op.permissions.length > 0).filter(
      (op) => !guarded.includes(op) && !isInactive(op.file),
    );
    expect(missing.map(label)).toEqual([]);
  });

  it.each(guarded.map((op) => [label(op), op] as const))(
    "%s answers 403 without the permission and passes the check with all of them",
    async (_, op) => {
      const entities = op.path.startsWith("/api/objects/") ? OBJECT_ENTITIES : [undefined];
      for (const entity of entities) {
        const params: Record<string, string> = entity ? { entity } : {};
        asUser([]);
        const denied = await call(op, { params });
        expect(denied.status, `${label(op)} entity=${entity ?? "-"} without permissions`).toBe(403);
        asUser(Object.values(PERMISSION));
        const allowed = await call(op, { params });
        expect(
          allowed.status,
          `${label(op)} entity=${entity ?? "-"} with all permissions`,
        ).not.toBe(403);
        expect(allowed.status).not.toBe(401);
      }
    },
  );

  it("needs USERS_EDIT to edit another user, USERS_EDIT_SELF to edit yourself", async () => {
    const op = ACTIVE.find((o) => o.method === "PUT" && o.path === "/api/users/{userId}")!;
    asUser([PERMISSION.USERS_EDIT_SELF]);
    expect((await call(op, { params: { userId: "999999" } })).status).toBe(403);
    asUser([PERMISSION.USERS_EDIT]);
    expect((await call(op, { params: { userId: "1" } })).status).toBe(403);
  });
});
