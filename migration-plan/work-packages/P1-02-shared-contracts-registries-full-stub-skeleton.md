# P1-02 · Shared contracts, registries & full stub skeleton

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | L (one to two sessions - split if it grows, PROTOCOL section 8) |
| Depends on | [P1-01](P1-01-scaffold-web-next-js-typescript-tooling-ci.md) |
| Unblocks | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md), [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-07](P1-07-generic-query-engine-legacy-query-order-limit-of.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-11](P1-11-typed-api-client-openapi-types-fetch-client-tans.md), [P1-13](P1-13-design-system-application-shell.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Freeze the TypeScript interfaces that all work packages code against and create a stub for **every** file that later WPs own, so no two agents ever need to edit the same file.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/contracts/**`
- `web/src/server/db/models/index.ts`
- `web/src/server/readmodels/index.ts`
- `web/src/server/hooks/index.ts`
- `web/src/lib/not-implemented.ts`
- `web/scripts/create-stubs.ts`
- (one-time) creation of every stub file listed in reference/*.md

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-02
- `migration-plan/architecture/directory-layout.md`
- `migration-plan/architecture/overview.md`
- `migration-plan/architecture/data-model.md`
- `migration-plan/reference/*.md`
- `all ADRs`

## Tasks

- [x] Contracts in `src/server/contracts/`: `RequestContext` (user, permissions, locale, mode, clock, db session), `ReadModel<Row>` (name, columns, `query(ctx, opts)` with optional `QueryAst`), `TriggerHook` (name, collection, timing, event, `when?`, `run(ctx, NEW, OLD)`), `Repository` API (`insert/update/delete/find` with hook execution), `GrocyError` hierarchy (`ConstraintError` = SQLite `RAISE(ABORT)`, `NotFoundError`, `PermissionMissingError`, `ValidationError`, `HttpError`), `ApiRouteDefinition` (`apiRoute({ permission?, auth?: "default" | "public" | "ical", handler })`), `AuthProvider`, `Translator`, `Config`. Document every interface with TSDoc.
- [x] Registries pre-wired with **all** entries: `db/models/index.ts` (36 models), `readmodels/index.ts` (45 read models + 3 permission read models are among them), `hooks/index.ts` (58 hooks, ordered per reference/db-triggers.md firing order).
- [x] Stub files: every model (`db/models/<table>.ts`), read model (`readmodels/<view>.ts`), hook (`hooks/<table>/<trigger>.ts`), API route (`app/api/**/route.ts`, exporting every legacy method + `OPTIONS` via `apiRoute` that returns 501 `{ "error_message": "Not implemented (WP Px-yy)" }`), UI page (`page.tsx` rendering `<NotMigrated wp="Px-yy" legacyRoute="..."/>`). Each stub header comment names the owning WP.
- [x] `scripts/create-stubs.ts` that generated them (kept for reference; never re-run after other WPs started).
- [x] A minimal in-memory implementation of contracts so `pnpm check` and `pnpm build` stay green.

## Out of scope

- Real implementations (later WPs)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `find web/src -name "*.ts*" | xargs grep -l "Owner WP:"` covers every row of reference/api-endpoints.md, ui-routes.md, db-tables.md, db-views.md, db-triggers.md.
- [x] Build green; hitting any API route returns 501 JSON; any page renders the placeholder.
- [ ] Contracts reviewed in GATE-1. Deferred to the human gate [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md); review guide: `notes/GATE-1__P1-02__review-guide.md`.

## Notes & pitfalls

- Contracts are frozen after GATE-1. Changing one later requires a new ADR (Proposed) + note to HUMAN.
- Next.js forbids different slug names at the same level: use `[productId]` for `/stock/products/{productIdToKeep}/merge/{productIdToRemove}` and `[choreId]` for the chores merge route.

## Handoff notes

**What exists** (all under `web/`):

| Path | Contents |
|---|---|
| `src/server/contracts/` | The frozen contracts, one module per topic, re-exported by `@/server/contracts` (see the table in `index.ts`). |
| `contracts/request-context.ts` | `RequestContext` (user, authenticated, permissions, locale, mode, config, clock, `userSettings.get()`, `database`, per-request `cache`, `afterCommit()`), `RequestUser`, and the AsyncLocalStorage helpers `runWithRequestContext`, `getRequestContext`, `tryGetRequestContext`. |
| `contracts/errors.ts` | `GrocyError` → `ConstraintError`, `NotFoundError`, `ValidationError`, `HttpError(status)` → `PermissionMissingError` (403, `Permission missing: X`), `NotImplementedError` (501). Domain errors carry no status: route handlers decide where legacy catches them. |
| `contracts/config.ts`, `clock.ts` | `GrocySettings` (all 55 settings; raw string overrides allowed, like `ExternalSettingValue`), `SettingName`, `FeatureFlag`, `GrocyMode`, `Config` (incl. `isFeatureEnabled`, `dataPath`, `mongodbUri`, `localizationPath`, `isEmbeddedInstall`), `Clock` (`now`, `nowLocalString`, `today`). |
| `contracts/permissions.ts` | `PERMISSION` constants, `PermissionName`, `PERMISSION_HIERARCHY` (ids 1–30 from `0110.sql`), `isPermissionName`. |
| `contracts/query.ts` | `QueryAst` (legacy `query[]`/`order`/`limit`/`offset`, all 14 operator spellings incl. the ignored negations), `RowFilter` (typed, **MongoDB semantics**), `SortSpec`, `FindOptions`, `SqlValue`. |
| `contracts/legacy-schema.ts` | **Generated.** `TABLE_NAMES`/`TableName`, a `<Table>Row` interface per table, `TableRow<T>`, `TableRequiredColumns`, `TABLE_SCHEMA` (type, NOT NULL, default SQL, pk per column); `VIEW_NAMES`/`ViewName`, `ViewRow<V>` (approximate types), `VIEW_SCHEMA`; `TRIGGER_SCHEMA` (58, firing order); `INSTEAD_OF_VIEW_NAMES`. |
| `contracts/repository.ts` | `Repository` (`find`, `findOne`, `findById`, `count`, `insert` → id, `insertOrReplace`, `update` with value or per-row function, `delete`), `InsertValues`, `UpdateValues`, `WriteTarget` (tables + `stock_next_use`), `TableDocument`, `LegacyModel`, `ModelRegistry`. |
| `contracts/read-model.ts`, `hooks.ts` | `ReadModel<Row>` (`name`, `columns`, `query(ctx, { where, query, order, limit, offset })`), `TriggerHook<T, E>` (`name`, `table`, `timing`, `event`, `when?`, `run(ctx, NEW, OLD)`), `HookContext` (= `RequestContext` + `repository` + `hookStack`). |
| `contracts/api.ts`, `auth.ts`, `i18n.ts` | `ApiRouteDefinition` (per method: `permission?`, `auth?: default/public/ical`, `handler({ request, params, searchParams, ctx, body() })`), `ApiRouteHandlers`, `ApiRouteFactory` (signature of `apiRoute`); `AuthProvider` (`authenticateRequest`, optional `verifyCredentials`); `Translator` (`__t`, `__n`). |
| `contracts/stubs.ts` | Stub factories used only by generated stubs: `stubReadModel`, `stubHook` (marked `stub: true`), `stubModel` (proxy that throws on use), `stubApiRoute` (501 JSON for each method + OPTIONS). |
| `contracts/testing.ts` | In-memory doubles for unit tests of foundation code: `createTestRequestContext`, `createTestConfig` (legacy defaults, PHP truthiness for flags), `createFixedClock`, `TEST_NOW`, `TEST_USER`. |
| `src/server/db/models/index.ts` | `models: ModelRegistry` (36) and `getModel(table)`. |
| `src/server/readmodels/index.ts` | `readModels` (45, `satisfies` the contract, specific types kept) and `getReadModel(view)`. |
| `src/server/hooks/index.ts` | `hooks` (58, in `TRIGGER_SCHEMA` order) and `hooksFor(table, timing, event)`. |
| `src/lib/not-implemented.ts` | Isomorphic: `notImplementedMessage(wp)`, `notImplementedResponse(wp)`, `WorkPackageId`, `isWorkPackageId`. |
| `scripts/create-stubs.ts` | The generator. `--check` verifies every inventory row has its file with the right `Owner WP:` header (299 files, 0 problems). Re-running without `--force` never overwrites a changed file. |
| Stubs | 36 models, 45 read models (legacy view SQL in the header), 58 hooks (trigger SQL in the header), 76 API route files + `api/[...notFound]`, 83 UI files (75 pages render `<NotMigrated>`, 8 non-page routes answer 501). |

**Verified:** `pnpm -C web check` (45 tests), `format:check`, `build`. `next start`: every API stub (incl. `OPTIONS`, `[...notFound]`, `by-barcode`, merge routes) answers `501 {"error_message":"Not implemented (WP Px-yy)"}`; `/`, `/api`, `/login`, static and dynamic pages render the placeholder; `(app)/api/page.tsx` and `app/api/**` coexist.

**Deviations from the plan**

- API stubs call `stubApiRoute()` from `@/server/contracts/stubs`, not `apiRoute()`: `apiRoute` belongs to P1-08 (`src/server/api/**`), which does not exist yet. Owners replace the whole stub with `apiRoute({...})`.
- `apiRoute` takes one definition **per HTTP method** (`{ GET: { permission, auth, handler }, POST: … }`) instead of a single `{ permission, auth, handler }`, because methods of one route file have different permissions (api-endpoints.md).
- `src/components/placeholder/not-migrated.tsx` (P1-13's folder) was created as a stub so the page stubs build. It carries `Owner WP: P1-13` and the P1-13 stub marker. Note: `notes/P1-13__P1-02__not-migrated-placeholder.md`.
- Row types and column metadata for all tables and views are generated into the contracts (`legacy-schema.ts`). The WP did not ask for them, but `ReadModel.columns`, `Repository` and `RowFilter` need them typed.
- No legacy behaviour changed, so there is no ADR-003 note to HUMAN.

**Known gaps / tips for dependants**

- **Every owner:** replace your stub's body and remove the `Stub created by P1-02: Not implemented (WP <ID>)` line. Keep the `Owner WP:` line (the `--check` mode and the GATE review rely on it). Never re-run `create-stubs.ts`.
- **P1-04:** the hook runner must skip hooks with `stub: true` (contract TSDoc). `Repository` rows use `id`; map to `_id` internally. `RowFilter` has MongoDB semantics on purpose. `TABLE_SCHEMA[t][i].defaultSql` gives every SQLite default.
- **P1-05/P1-06:** export the Mongoose model under the table name with type `LegacyModel<"<table>">`; the registry is typed `ModelRegistry`. `TableRow`/`TABLE_SCHEMA` are the column truth.
- **P1-07:** parse into `QueryAst`; `!<`, `!>`, `!>=`, `!<=`, `!§` are valid syntax that legacy ignores. Column types for numeric comparison: `TABLE_SCHEMA`/`VIEW_SCHEMA` (view types are empty for computed columns).
- **P1-08:** implement `apiRoute` with the `ApiRouteFactory` signature; `body()` is the port of `GetParsedAndFilteredRequestBody`.
- **P1-09:** build `RequestContext` and run handlers inside `runWithRequestContext`; implement `AuthProvider`.
- **Read-model owners:** `ReadModel<ViewRow<"x">>` is a starting point; declare a precise row interface in your own file if you like (the registry keeps your type). `columns` must stay equal to `VIEW_SCHEMA` (registry test). One view column is literally named `-1` (`products_current_substitutions`).
- **Unit tests** that need a context before P1-09 exists: `createTestRequestContext()` from `@/server/contracts/testing`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-11 · agent-c464 · Claimed P1-02 (lost the P0-02 race first). Wrote the contracts, the generator, registries and 299 stubs plus the placeholder; check/format/build green, smoke-tested 501s and placeholders with `next start`. Notes to ALL, P1-13, P1-08 (unknown /api path behaviour) and GATE-1. Next step: none (done; GATE-1 reviews the contracts).
