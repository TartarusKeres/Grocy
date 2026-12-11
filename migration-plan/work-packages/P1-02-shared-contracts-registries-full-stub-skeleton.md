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

- [ ] Contracts in `src/server/contracts/`: `RequestContext` (user, permissions, locale, mode, clock, db session), `ReadModel<Row>` (name, columns, `query(ctx, opts)` with optional `QueryAst`), `TriggerHook` (name, collection, timing, event, `when?`, `run(ctx, NEW, OLD)`), `Repository` API (`insert/update/delete/find` with hook execution), `GrocyError` hierarchy (`ConstraintError` = SQLite `RAISE(ABORT)`, `NotFoundError`, `PermissionMissingError`, `ValidationError`, `HttpError`), `ApiRouteDefinition` (`apiRoute({ permission?, auth?: "default" | "public" | "ical", handler })`), `AuthProvider`, `Translator`, `Config`. Document every interface with TSDoc.
- [ ] Registries pre-wired with **all** entries: `db/models/index.ts` (36 models), `readmodels/index.ts` (45 read models + 3 permission read models are among them), `hooks/index.ts` (58 hooks, ordered per reference/db-triggers.md firing order).
- [ ] Stub files: every model (`db/models/<table>.ts`), read model (`readmodels/<view>.ts`), hook (`hooks/<table>/<trigger>.ts`), API route (`app/api/**/route.ts`, exporting every legacy method + `OPTIONS` via `apiRoute` that returns 501 `{ "error_message": "Not implemented (WP Px-yy)" }`), UI page (`page.tsx` rendering `<NotMigrated wp="Px-yy" legacyRoute="..."/>`). Each stub header comment names the owning WP.
- [ ] `scripts/create-stubs.ts` that generated them (kept for reference; never re-run after other WPs started).
- [ ] A minimal in-memory implementation of contracts so `pnpm check` and `pnpm build` stay green.

## Out of scope

- Real implementations (later WPs)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `find web/src -name "*.ts*" | xargs grep -l "Owner WP:"` covers every row of reference/api-endpoints.md, ui-routes.md, db-tables.md, db-views.md, db-triggers.md.
- [ ] Build green; hitting any API route returns 501 JSON; any page renders the placeholder.
- [ ] Contracts reviewed in GATE-1.

## Notes & pitfalls

- Contracts are frozen after GATE-1. Changing one later requires a new ADR (Proposed) + note to HUMAN.
- Next.js forbids different slug names at the same level: use `[productId]` for `/stock/products/{productIdToKeep}/merge/{productIdToRemove}` and `[choreId]` for the chores merge route.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
