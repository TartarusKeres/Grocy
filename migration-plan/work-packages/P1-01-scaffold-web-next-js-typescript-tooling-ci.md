# P1-01 · Scaffold web/ (Next.js, TypeScript, tooling, CI)

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M (about one session) |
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

- [ ] Create the app with the latest stable Next.js (App Router, `src/` dir, TypeScript, ESLint, Tailwind CSS v4), pnpm, Node LTS pinned via `engines` + `.nvmrc`.
- [ ] `tsconfig`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` off (Mongoose friction), path alias `@/*` -> `src/*`.
- [ ] Pre-install **all** dependencies listed in reference/dependencies.md (pin exact versions) so later WPs rarely touch `package.json`.
- [ ] `next.config.ts`: `output: "standalone"`, `serverExternalPackages` for native modules (sharp, argon2 binding, better-sqlite3), `basePath` from build-time env `GROCY_BASE_PATH` (see ADR-009).
- [ ] ESLint flat config with architectural rules from architecture/conventions.md (e.g. `no-restricted-imports`: `mongoose`/`@/server/db/models/*` only importable inside `src/server/db/**`, `src/server/readmodels/**`, `src/server/hooks/**`; `@/server/**` never importable from client components; `server-only` marker enforced).
- [ ] Scripts: `dev`, `build`, `start`, `typecheck`, `lint`, `format`, `test` (vitest), `test:e2e` (playwright), `check` (= typecheck + lint + test).
- [ ] Initialise shadcn/ui (`components.json`, `src/lib/utils.ts`), minimal root `layout.tsx` (html/body/fonts only).
- [ ] GitHub Actions workflow `web-ci.yml`: install, `pnpm check`, build; uses a MongoDB replica-set service container for integration tests.
- [ ] `web/README.md`: how to run locally (incl. `docker run mongo --replSet rs0` one-liner), scripts, link to migration-plan.

## Out of scope

- Any feature code
- Docker production image (P7-03)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `pnpm -C web check` and `pnpm -C web build` pass on a clean clone.
- [ ] CI workflow runs on PRs touching `web/**`.
- [ ] Lint rule violations demonstrated by a failing sample (then removed).

## Notes & pitfalls

- After this WP is done, `web/package.json` and `web/pnpm-lock.yaml` become **shared-append** files (see PROTOCOL.md section 6).
- Ownership of `vitest.config.ts` and `playwright.config.ts` passes to P1-12 afterwards.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
