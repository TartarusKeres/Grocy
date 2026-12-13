<!-- Owner WP: P7-04b -->

# Developer guide

Grocy's web app is Next.js 16.5 (App Router, React 19, TypeScript) on MongoDB 8 through Mongoose 9. It is a port of the PHP app in the repository root, which stays as the read-only reference
("oracle") until cutover. Business logic must match the legacy app exactly; the UI is new
(shadcn/ui, Tailwind 4, TanStack Query and Table). English only.

Setup, scripts and lint rules: [`web/README.md`](../../README.md). Tests: [Testing](testing.md).
How work is planned and merged: [Migration workflow](migration-workflow.md).

## Architecture

```mermaid
flowchart TB
  B[Browser: client components] -- "reads (RSC payload)" --> PX[proxy.ts: session cookie check]
  PX --> P["Pages and layouts, src/app/(app)/**"]
  P --> F["Feature loaders, src/features/*"]
  B -- "writes (typed fetch, src/client/api)" --> A["API routes, src/app/api/** (apiRoute)"]
  F --> S[Services, src/server/services/**]
  A --> S
  S --> RM["Read models, src/server/readmodels (= legacy SQL views)"]
  S --> R["Repository + hook runner, src/server/db"]
  R --> H["Hooks, src/server/hooks (= legacy SQL triggers)"]
  H --> R
  RM --> DB[(MongoDB replica set)]
  R --> DB
  S --> FS[(data directory: storage, plugins, overrides)]
```

**Reads.** A page is a Server Component. Its layout resolves the request context (user,
permissions, settings) through `@/server/auth`; the page calls a feature loader or service directly,
which queries read models. No HTTP round trip.

**Writes.** Client components call the REST API with the typed client (`src/client/api`, types
generated from `../grocy.openapi.json` into `src/generated/`). A route handler is declared with
`apiRoute({ POST: { permission, handler } })` from `@/server/api`: it authenticates, checks the
permission, sanitises the body like legacy HTMLPurifier (`null` is stored as `""`), and runs the
handler. Services write through the repository inside `withTransaction`. The client then invalidates
its queries and calls `router.refresh()`.

**Legacy SQL in TypeScript.** Each legacy view is a read model `readmodels/<view>.ts` and each legacy
trigger a hook `hooks/<table>/<trigger>.ts`, named 1:1 so they stay greppable. The file header keeps
the legacy SQL as the specification. The hook runner reproduces SQLite semantics:
`recursive_triggers = OFF`, `RAISE(ABORT)` as `ConstraintError`, SQLite type affinity on writes.

## Cross-cutting modules

| Need                         | Use                                                                                        | Instead of (legacy)                 |
| ---------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------- |
| Current user, settings, DB   | the request context `ctx` (`RequestContext` from `@/server/contracts`)                     | `GROCY_USER_ID` and other constants |
| Time                         | `ctx.clock` / `@/server/clock` (`GROCY_FAKE_NOW` in tests)                                 | `date()`, `datetime('now')`         |
| Settings and feature flags   | `ctx.config.settings`, `isFeatureEnabled()` from `@/server/config`                         | `GROCY_*` constants                 |
| Database writes              | `repository` / `createRepository(ctx)` from `@/server/db/repository`, `withTransaction`    | PDO, LessQL                         |
| Side effects after commit    | `ctx.afterCommit(fn)`                                                                      | none (legacy wrote eagerly)         |
| Errors                       | `GrocyError`, `ValidationError`, `NotFoundError`, `ConstraintError` (`@/server/contracts`) | `\Exception`                        |
| Query parameters (`query[]`) | `src/server/query`                                                                         | LessQL `where()`                    |
| Logging                      | `createLogger(name)` from `@/server/log` (pino)                                            | none                                |
| Strings and plurals          | `src/server/i18n`, `useT()` from `src/i18n`                                                | `LocalizationService`, gettext JS   |

Contracts in `src/server/contracts/**` (table and view row types, `TABLE_SCHEMA`, permissions,
request context) are frozen: only additive changes.

## Repository layout

```text
<repo root>
├── web/                    the new app (this guide)
│   ├── src/app/            routes: (app)/<legacy route>/page.tsx, (public)/login, api/**/route.ts
│   ├── src/features/       page-specific components and server loaders, one folder per feature
│   ├── src/components/     ui/ (shadcn, generated), layout/, providers/, runtime/, grocy/<component>/
│   ├── src/client/api/     typed fetch client and TanStack Query setup
│   ├── src/lib/            isomorphic helpers (formatting, grocycode)
│   ├── src/i18n/           client translation provider
│   ├── src/server/         server-only code: contracts, config, db, readmodels, hooks, services, api, auth, plugins, query, i18n
│   ├── tests/              helpers/ (fixtures, parity), e2e/ (Playwright)
│   ├── scripts/            backup.ts, gen-api-types.ts, create-stubs.ts
│   ├── docker/, Dockerfile, docker-compose.yml
│   └── docs/               these pages
├── migration-plan/         plan, work packages, ADRs, protocol, the mp tool
├── oracle/                 legacy runner, fixtures (empty, demo, edge), harness; removed at cutover
├── grocy.openapi.json      API description (frozen; types are generated from it)
└── controllers/, services/, views/, migrations/, ...   legacy PHP app, read-only
```

Every path belongs to exactly one work package; the map is
[`migration-plan/architecture/directory-layout.md`](../../../migration-plan/architecture/directory-layout.md).

## Conventions (short)

The full list: [`architecture/conventions.md`](../../../migration-plan/architecture/conventions.md).

- Domain field names stay snake_case as in the legacy database (`product_id`), everywhere including
  the UI. Functions are camelCase and name their legacy source: `/** Port of StockService::AddProduct */`.
- Named exports only (Next.js special files excepted). Files kebab-case, except legacy-named
  read models, hooks and models.
- `src/server/**` starts with `import "server-only";`. Client code never imports `@/server/**`
  (types excepted). No `new Date()`, `Date.now()` or `console.*` in server code.
- `""` and `null` are different values, exactly where the legacy SQL distinguishes them
  (`IS NULL`, `IFNULL`). Read models return `null` for stored `""`.
- Every deliberate difference from legacy business logic is recorded as a decision
  (`mp decide`, kept as `migration-plan/notes/HUMAN__<WP>__<slug>.md` for review).
- Architectural decisions: [`migration-plan/decisions/`](../../../migration-plan/decisions/README.md)
  (ADR-001 to ADR-011; ADR-011 lists what this version does not port).

## Common tasks

**Add an API operation.** Replace the route's stub with `apiRoute(...)`, call a service, add a
`route.int.test.ts` next to it that calls the handlers with a mocked request context (pattern:
any existing `route.int.test.ts` under `src/app/api/`).

**Add a page.** `src/app/(app)/<route>/page.tsx` loads data on the server and renders a feature
component from `src/features/<feature>/`. Use the shared components (`src/components/grocy/`,
browse them at `/ui-gallery` in `pnpm dev`) and add a Playwright smoke test.

**Port a view or trigger.** Keep the legacy SQL header, implement, then prove it with
`expectReadModelParity` or `expectTriggerParity` against all three fixtures
([Testing](testing.md)).

**Look up legacy behaviour.** Do not guess: `mp php <Class>::<method>`, `mp sql <view>`,
`mp page </route>`, or run the legacy app with `mp oracle up edge` and
`mp oracle api GET /api/...` ([Migration workflow](migration-workflow.md)).
