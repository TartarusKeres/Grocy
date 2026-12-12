# Coding conventions

These conventions apply to all code under `web/` and `oracle/`. Lint enforces them where possible (P1-01). The rest is checked in review and in the Definition of Done.

## General

- TypeScript `strict`. No `any` except at validated boundaries; prefer `unknown` plus zod.
- Named exports. No default exports, except where Next.js requires them (`page.tsx`, `layout.tsx`, `route.ts` handlers, config files).
- Files and folders use `kebab-case`. React components use `PascalCase`.
  - **Exception:** files that mirror a legacy name keep the legacy snake_case name: `readmodels/<view>.ts`, `hooks/<table>/<trigger>.ts`, `db/models/<table>.ts`. They stay greppable 1:1.
- **Data field names stay snake_case**, exactly as in the legacy DB and API (`product_id`, `best_before_date`). Do not camelCase domain data anywhere, not even in the UI. Mapping layers create bugs.
- Function names use camelCase. Service functions keep a recognisable link to the legacy method: `AddProduct` → `addProduct`. The function's TSDoc names the legacy source: `/** Port of StockService::AddProduct */`.
- No new global state. Request-scoped data comes from the request context (P1-02 contracts).

## Server code (`src/server/**`)

- Every module starts with `import "server-only";`.
- **Time.** Never call `new Date()` or `Date.now()` directly. Use `clock` from `@/server/clock`: `clock.now()`, `clock.nowLocalString()`, `clock.today()`. The oracle parity tests depend on this.
- **Writes** go only through the repository (`@/server/db/repository`). Only `src/server/db/**`, `readmodels/**` and `hooks/**` may import models. Lint enforces this.
- **Multi-document writes** run in `withTransaction()`. Services that the API calls open the transaction at service level. Nested calls join it.
- **Errors** are thrown as `GrocyError` subclasses (P1-02 contracts). Reuse the legacy exception message where one exists (the UI shows `error_message`); cite the legacy line in a comment. Byte-identical API errors are no longer required (ADR-011).
- **Permissions** are checked in route handlers and page loaders (`requirePermission`), mirroring where legacy checks them. Services do not check permissions unless legacy does so inside the service.
- **No raw string-built queries.** Use the query engine (P1-07) for the generic syntax.
- **Logging** goes through `@/server/log`. Never log secrets, tokens or password hashes.

## Read models (`src/server/readmodels/<view>.ts`)

- Export one `ReadModel` object named like the view (`export const stock_current: ReadModel<StockCurrentRow>`).
- `columns` must list the legacy column names in order. A test compares them against the snapshot keys.
- Put the original SQL view name, and the migration file holding its final definition, in the file header.
- Use pipelines (`$lookup`, `$group`) for relational views. Use TypeScript for recursive or graph logic. Measure with the `demo` fixture; anything over 200 ms needs a note in the handoff.

## Hooks (`src/server/hooks/<table>/<trigger>.ts`)

- One `TriggerHook` per file, named exactly like the trigger.
- Copy the original trigger SQL into the file header as a comment. It serves as the reviewable spec.
- Hooks write only through the context's repository handle, so that nested hooks fire.
- `RAISE(ABORT, 'msg')` → `throw new ConstraintError('msg')`, with the identical message.

## API route handlers (`src/app/api/**/route.ts`)

- Thin adapters: `export const { GET, POST, OPTIONS } = apiRoute({ ... })`.
- Request parsing and validation use zod, with clear English messages (legacy wording where one exists). No CORS, no API keys (ADR-011).
- No business logic in handlers. Call services.

## UI code

- Server Components by default. Add `"use client"` only for interactivity.
- Use the P4-11 page templates. Do not invent page chrome.
- Use only shadcn/ui and `components/grocy/*` primitives. Do not add another UI library without an ADR.
- **Strings.** English only (ADR-011). Use the legacy English wording where one exists (`git grep` the Blade view or JS you are porting). If the contracts define `t()`/`__t()`, they are pass-throughs; never search or edit `localization/`.
- **Numbers and dates** use the `src/lib/format` helpers (P1-10), which apply the user settings for decimal places (locale fixed to `en`).
- **Accessibility.** Labels on every input, focus order matching the scanner workflow, and no colour-only status indicators.
- **Feature flags.** Hide UI for disabled features (`isFeatureEnabled`) exactly where legacy hides it. Features dropped by ADR-011 are always hidden.

## Testing

| Kind | Location | Runner | Required for |
|---|---|---|---|
| Unit | next to the source, `*.test.ts(x)` | Vitest `unit` | all logic |
| Integration (DB) | next to the source, `*.int.test.ts` | Vitest `integration` (MongoMemoryReplSet) | services, repository, hooks, read models |
| Read-model parity | `readmodels/<view>.int.test.ts` | `expectReadModelParity(view, fixture)` | every read model × fixtures `empty`, `demo`, `edge` |
| Trigger parity | `hooks/<table>/<trigger>.int.test.ts` | `expectTriggerParity(...)` | every hook |
| API integration | next to the route, `route.int.test.ts` | Vitest `integration` | every API operation (ADR-011: replaces PHP golden files) |
| Component | next to the component, `*.test.tsx` | Vitest + Testing Library | Phase 4 components |
| E2E | `web/tests/e2e/<feature>.spec.ts` | Playwright | every page (smoke), journeys in P8-02a/b |

- While working, run `mp check --related`; the full `mp check` runs once, inside `mp done`.
- Tests never depend on wall-clock time. Use the fixture instant or `GROCY_FAKE_NOW`.
- Tests never hit the network. Record HTTP fixtures (OpenFoodFacts, webhooks).
- Never weaken another WP's tests. Write a note instead.

## Git

- WP branches are named `wp/<ID>-<slug>` (`mp claim` creates them). Commit messages are `<ID>: <imperative summary>` with the trailer `Agent: <agent>`. Plan-only commits use `plan: …`.
- Keep commits focused. Never mix plan edits with code (PROTOCOL section 8).
