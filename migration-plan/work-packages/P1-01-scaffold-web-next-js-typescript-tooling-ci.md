# P1-01 · Scaffold web/ (Next.js, TypeScript, tooling, CI)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | base |
| Depends on | — |
| Unblocks | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P7-03](P7-03-docker-compose-backups-upgrades.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

An empty but fully wired Next.js + TypeScript project in `web/` with every agreed dependency pre-installed and all quality gates runnable.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/package.json`
- `web/pnpm-lock.yaml`
- `web/tsconfig.json`
- `web/next.config.ts`
- `web/eslint.config.mjs`
- `web/prettier.config.mjs`
- `web/vitest.config.ts`
- `web/playwright.config.ts`
- `web/components.json`
- `web/postcss.config.mjs`
- `web/.env.example`
- `web/.gitignore`
- `web/README.md`
- `web/src/app/layout.tsx`
- `web/.nvmrc`, `web/.prettierignore`, `web/pnpm-workspace.yaml` (native build approvals), `web/AGENTS.md` (written by `next dev`)
- `web/src/lib/utils.ts` (shadcn `cn` helper, per directory-layout.md)
- `web/src/app/globals.css`: **initial version only**, because the Tailwind/shadcn init tasks write it. P1-13 owns it.
- `.github/workflows/web-ci.yml`
- `.gitignore` (append web entries only)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-01
- `migration-plan/decisions/ADR-001-target-stack.md`
- `migration-plan/decisions/ADR-005-ui-stack.md`
- `migration-plan/reference/dependencies.md`
- `migration-plan/architecture/conventions.md`

## Tasks

- [x] Create the app with the latest stable Next.js (App Router, `src/` dir, TypeScript, ESLint, Tailwind CSS v4), pnpm, Node LTS pinned via `engines` + `.nvmrc`.
- [x] `tsconfig`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` off (Mongoose friction), path alias `@/*` -> `src/*`.
- [x] Pre-install **all** dependencies listed in reference/dependencies.md (pin exact versions) so later WPs rarely touch `package.json`.
- [x] `next.config.ts`: `output: "standalone"`, `serverExternalPackages` for native modules (sharp, argon2 binding, better-sqlite3), `basePath` from build-time env `GROCY_BASE_PATH` (see ADR-009).
- [x] ESLint flat config with architectural rules from architecture/conventions.md (e.g. `no-restricted-imports`: `mongoose`/`@/server/db/models/*` only importable inside `src/server/db/**`, `src/server/readmodels/**`, `src/server/hooks/**`; `@/server/**` never importable from client components; `server-only` marker enforced).
- [x] Scripts: `dev`, `build`, `start`, `typecheck`, `lint`, `format`, `test` (vitest), `test:e2e` (playwright), `check` (= typecheck + lint + test).
- [x] Initialise shadcn/ui (`components.json`, `src/lib/utils.ts`), minimal root `layout.tsx` (html/body/fonts only).
- [x] GitHub Actions workflow `web-ci.yml`: install, `pnpm check`, build; uses a MongoDB replica-set service container for integration tests.
- [x] `web/README.md`: how to run locally (incl. `docker run mongo --replSet rs0` one-liner), scripts, link to migration-plan.

## Out of scope

- Any feature code
- Docker production image (P7-03)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `pnpm -C web check` and `pnpm -C web build` pass on a clean clone.
- [x] CI workflow runs on PRs touching `web/**`.
- [x] Lint rule violations demonstrated by a failing sample (then removed).

## Notes & pitfalls

- After this WP is done, `web/package.json` and `web/pnpm-lock.yaml` become **shared-append** files (see PROTOCOL.md section 6).
- Ownership of `vitest.config.ts` and `playwright.config.ts` passes to P1-12 afterwards.

## Handoff notes

**What exists** (all under `web/` unless noted)

| File | What it does |
|---|---|
| `package.json` | Name `grocy-web`, ESM. `engines.node >=26 <27`, `packageManager pnpm@12.29.0`. All dependencies from reference/dependencies.md are pinned to exact versions. Scripts: `dev`, `build`, `start`, `typecheck` (`next typegen && tsc --noEmit`), `lint` (`--max-warnings=0`), `format`, `format:check`, `test`, `test:watch`, `test:e2e`, `check` |
| `.nvmrc` | `26` (Node 26 LTS) |
| `pnpm-workspace.yaml` | `allowBuilds`: approves native builds (better-sqlite3, sharp, esbuild, unrs-resolver) and denies swagger-ui's telemetry and tree-sitter |
| `tsconfig.json` | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes: false`, `noImplicitOverride`, `types: ["node"]`, alias `@/*` → `src/*` |
| `next.config.ts` | `output: "standalone"`, `basePath` from build-time `GROCY_BASE_PATH` through the exported `normalizeBasePath()` (tested in `next.config.test.ts`: trims trailing `/`, rejects values without a leading `/`), `serverExternalPackages` for the native and DB packages, `poweredByHeader: false` |
| `eslint.config.mjs` | next core-web-vitals + typescript + prettier, plus the architectural rules (see the table in `web/README.md`). Local plugin `grocy` with the rules `require-server-only` (autofix) and `no-server-import-in-client`. Ignores `src/components/ui/**` and `src/generated/**` |
| `prettier.config.mjs`, `.prettierignore` | printWidth 100, Tailwind class sorting (also inside `cn()`/`cva()`) |
| `vitest.config.ts` | Projects `unit`, `component` (jsdom) and `integration`. `server-only` aliased to an empty module. Passes to P1-12 |
| `playwright.config.ts` | `tests/e2e`, Chromium, waits on the port. Env: `PLAYWRIGHT_BASE_URL`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, `GROCY_BASE_PATH`. Passes to P1-12 |
| `postcss.config.mjs` | Tailwind v4 through `@tailwindcss/postcss` |
| `components.json` | shadcn/ui, `radix-nova` style, lucide icons, RSC, CSS variables |
| `src/lib/utils.ts` | `cn()`, re-exported from shadcn's `cn` package |
| `src/app/layout.tsx` | html/body only. Roboto via `@fontsource/roboto`. Passes to P1-13 |
| `src/app/globals.css` | Initial seed from `shadcn init`, with `--font-sans` set to Roboto. Owned by P1-13 |
| `.env.example` | `GROCY_BASE_PATH`, `GROCY_MONGODB_URI`, `GROCY_DATAPATH`, `GROCY_LOCALIZATION_PATH`, `GROCY_FAKE_NOW` |
| `AGENTS.md` | Written by `next dev` itself. Committed so the tree stays clean. Read it: Next 16.5 docs are in `node_modules/next/dist/docs/` |
| `README.md` | Local setup (MongoDB replica-set one-liner), scripts, tests, lint rules |
| `/.github/workflows/web-ci.yml` | On PRs and pushes to `nextjs-migration` that touch `web/**`. Job `check`: starts a `mongo:8.3` replica set, then install, `format:check`, `check`, `build`. Job `e2e`: build, then Playwright with `--pass-with-no-tests` |

**Verified:** on a clean clone, `pnpm install --frozen-lockfile`, `format:check`, `check` (13 tests) and `build` pass. A build with `GROCY_BASE_PATH=/grocy/` succeeds, and `GROCY_BASE_PATH=grocy` fails with a clear error. A temporary Playwright smoke test against `next start` passed. Lint rules were demonstrated on a temporary violating sample (13 expected errors: server-only marker, Mongoose/model imports outside the DB layer, client→server import via alias and relative path, banned `moment`, default export, `console.*`, `Date.now()`/`new Date()`), with the type-only import, the clock module and the models file correctly allowed. The sample was then removed.

**Deviations**

- TypeScript 6.0.3 instead of 7 (typescript-eslint supports only `<6.1`).
- TanStack Table 8 and FullCalendar 6 are held at the ADR-005 majors.
- Cache Components off.
- Tailwind through PostCSS.
- `shadcn` and `cn` added as runtime deps by shadcn init.

All of these are listed in `notes/HUMAN__P1-01__toolchain-versions-and-decisions.md`. Root `.gitignore` needed no web entries: `web/.gitignore` covers `web/`.

**Gaps / for dependants**

- **P1-02:** `src/server/**` files must start with `import "server-only";` or lint fails. Stubs with `export default` fail lint outside Next.js special files.
- **P1-11:** `openapi-typescript` declares peer TypeScript `^5`. Verify it under TS 6.
- **P1-12:** see `notes/P1-12__P1-01__vitest-and-playwright-config-handover.md`. Still to wire: jest-dom setup, Mongo global setup, fixture seeding.
- **P1-13:** see `notes/P1-13__P1-01__root-layout-globals-and-fonts.md`. There is no `page.tsx` yet, so `/` is 404.
- **P5-01:** `swagger-ui-react` declares React ≤ 18 peers. Check the page at runtime.
- **P7-03:**
  - Run `node .next/standalone/server.js` and copy `.next/static` and `public/` into the image.
  - `GROCY_BASE_PATH` is a build arg.
  - Native modules: better-sqlite3, sharp, @node-rs/argon2.
- **Everyone:** use Node 26 + pnpm 12 (`notes/ALL__P1-01__web-toolchain.md`).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-11 · agent-4094 · Claimed P1-01 and scaffolded `web/` (Next 16.5.1, React 19.3, TS 6.0, Node 26, pnpm 12). Pinned every reference/dependencies.md package, added the architectural ESLint rules (demonstrated on a removed sample), set up Vitest projects, Playwright, shadcn init and CI. Verified check/build on a clean clone. Wrote notes to HUMAN, ALL, P1-12 and P1-13. Next step: none (done).
