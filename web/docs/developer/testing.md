<!-- Owner WP: P7-04b -->

# Testing

Business logic must behave exactly like legacy Grocy. The tests prove it against snapshots taken
from the running PHP app, so a port is done when its parity test passes, not when it looks right.

## Test kinds

| Kind              | File                                  | Runner / helper                                     | Required for                    |
| ----------------- | ------------------------------------- | --------------------------------------------------- | ------------------------------- |
| Unit              | `*.test.ts` next to the source        | Vitest project `unit`                               | all logic                       |
| Component         | `*.test.tsx` next to the component    | Vitest project `component` (jsdom, Testing Library) | shared components               |
| Integration       | `*.int.test.ts` next to the source    | Vitest project `integration` (MongoMemoryReplSet)   | services, repository            |
| Read-model parity | `readmodels/<view>.int.test.ts`       | `expectReadModelParity(view, fixture)`              | every read model, every fixture |
| Trigger parity    | `hooks/<table>/<trigger>.int.test.ts` | `expectTriggerParity(fixture, sql, call, tables)`   | every hook                      |
| API               | `route.int.test.ts` next to the route | Vitest `integration`, handlers called directly      | every API operation             |
| End to end        | `tests/e2e/<feature>.spec.ts`         | Playwright (Chromium) against `pnpm dev`            | every page (smoke)              |

Tests never use the wall clock (the fixture instant or `GROCY_FAKE_NOW`) and never the network
(record HTTP responses and inject `fetch`).

## Fixtures

`oracle/fixtures/<name>/` holds three legacy databases, each with `grocy.db`, `storage/`, table
dumps (`dump/*.json`) and the result of every legacy view (`views/*.json`), taken at a fixed
instant: `empty` (fresh install), `demo` (the legacy demo data) and `edge` (unusual rows: `""` versus
`NULL`, inactive rows, odd conversions). Start with `edge`. Inspect them with
`mp fixture <fx> <table|view> [col=val]` and `mp sqlite <fx> "<SQL>"`; never read the JSON whole.

Helpers (`tests/helpers`, imported relatively):

- `setupFixtureDatabase("edge")`: Vitest lifecycle that seeds a fresh MongoDB database from a
  fixture; `fx.context({ permissions })` gives a request context. Permissions are not expanded:
  pass `Object.values(PERMISSION)` for a full admin.
- `expectReadModelParity("stock_current", "edge")`: the read model must return the snapshot rows
  (same columns in legacy order, rows as a multiset, numbers numerically).
- `expectTriggerParity("edge", "DELETE FROM products WHERE id = 3", (repo) => repo.delete("products", 3), ["products", "stock"])`:
  runs the SQL on a copy of the fixture SQLite (legacy triggers) and the call on MongoDB (hooks),
  then compares the tables row by row, errors included. The SQL may be a function that receives
  the SQLite oracle.
- `setupTestDatabase(prefix)` (`@/server/db/testing`): an empty database for repository-level tests.

## API route tests

Mock the request context, import the route, call the handler (full example:
`src/app/api/user/route.int.test.ts`):

```ts
const auth = vi.hoisted(() => ({ ctx: undefined as RequestContext | undefined }));
vi.mock("@/server/api/context", () => ({
  resolveApiRequestContext: () => Promise.resolve(auth.ctx),
}));

const fx = setupFixtureDatabase("edge");
const { GET } = await import("./route");

it("lists users", async () => {
  auth.ctx = fx.context({ permissions: Object.values(PERMISSION) });
  const response = await GET(apiRequest("GET", "/user"), routeContext());
  expect(response.status).toBe(200);
});
```

`apiRequest`, `read` and `routeContext` come from `@/server/services/users/testing`.

## Playwright

```ts
import { test, expect } from "@playwright/test";
import { useFixture, useLogin } from "../helpers/playwright";

test.describe.configure({ mode: "serial" }); // the fixture reset is shared: never run in parallel
useFixture(test, "edge"); // resets the database before the file
useLogin(test); // admin/admin, cached per run
```

The dev server needs a MongoDB replica set (`GROCY_MONGODB_URI`). `tests/helpers/cli/seed-rows.ts
<table> '<json>'` adds rows a fixture lacks.

## Running tests

From the repository root, through `mp` (it uses the pinned Node 26 and pnpm 12 and condenses output;
full logs in `.mp/logs`):

| Command                         | Runs                                                         |
| ------------------------------- | ------------------------------------------------------------ |
| `mp check --related`            | typecheck, lint, the tests related to your changes, prettier |
| `mp check`                      | everything (`mp done` runs it before merging)                |
| `mp test web/src/.../x.test.ts` | single files; paths relative to the repository root          |
| `mp e2e tests/e2e/x.spec.ts`    | Playwright with the preinstalled Chromium                    |

Without `mp`: `pnpm check`, `pnpm test --project unit`, `pnpm test:e2e` in `web/`.

Integration tests start an in-memory replica set per worker; set `GROCY_TEST_MONGODB_URI` to reuse an
external one.
