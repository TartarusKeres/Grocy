# Grocy web (Next.js + TypeScript + MongoDB)

The new Grocy application. It replaces the PHP app in the repository root, which stays as the
read-only reference ("oracle") until cutover. The migration is planned and tracked in
[`../migration-plan/`](../migration-plan/README.md); read
[`PROTOCOL.md`](../migration-plan/PROTOCOL.md) and
[`architecture/conventions.md`](../migration-plan/architecture/conventions.md) before changing code
here.

## Requirements

| Tool    | Version                                                    |
| ------- | ---------------------------------------------------------- |
| Node.js | 26 LTS (see [`.nvmrc`](.nvmrc), enforced via `engines`)    |
| pnpm    | 12 (pinned via `packageManager`; `corepack` or `npm i -g`) |
| MongoDB | 8.x, as a **replica set** (transactions are required)      |
| Docker  | optional, for MongoDB                                      |

## Run locally

```bash
# 1. MongoDB as a single-node replica set (data is kept in the "grocy-mongo" volume)
docker run -d --name grocy-mongo -p 27017:27017 -v grocy-mongo:/data/db mongo:8.3 --replSet rs0 --bind_ip_all \
  && sleep 3 && docker exec grocy-mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'

# 2. Configuration
cp .env.example .env.local      # adjust GROCY_MONGODB_URI etc. if needed

# 3. Install and start
pnpm install
pnpm dev                        # http://localhost:3000
```

Settings keep their legacy names from `config-dist.php` and are overridden with `GROCY_<NAME>`
environment variables (ADR-009). See [`.env.example`](.env.example).

`GROCY_BASE_PATH` (serving under a sub-path such as `/grocy`) is read at **build time**, because
Next.js inlines it into the client bundle.

## Scripts

| Script                      | What it does                                                         |
| --------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                  | Development server                                                   |
| `pnpm build` / `pnpm start` | Production build (`output: "standalone"`) / serve it                 |
| `pnpm typecheck`            | `next typegen` (route types) + `tsc --noEmit`                        |
| `pnpm lint`                 | ESLint, zero warnings allowed, including the architectural rules     |
| `pnpm format`               | Prettier (with the Tailwind class sorter); `format:check` only reads |
| `pnpm test`                 | Vitest: projects `unit`, `component` and `integration`               |
| `pnpm test:e2e`             | Playwright (starts `pnpm dev`, or `pnpm start` when `CI` is set)     |
| `pnpm check`                | `typecheck` + `lint` + `test`: must be green before every merge      |

Run a single Vitest project with `pnpm test --project unit` (or `component`, `integration`).

### Tests

| Kind        | File pattern                       | Environment                         |
| ----------- | ---------------------------------- | ----------------------------------- |
| Unit        | `*.test.ts` next to the source     | Node                                |
| Component   | `*.test.tsx` next to the component | jsdom + Testing Library             |
| Integration | `*.int.test.ts` next to the source | Node + MongoDB (MongoMemoryReplSet) |
| E2E         | `tests/e2e/<feature>.spec.ts`      | Playwright, Chromium                |

`server-only` is aliased to an empty module in Vitest, so server modules can be unit-tested.

If the installed `@playwright/test` version has no matching browser on your machine, either run
`pnpm exec playwright install chromium` or point `PLAYWRIGHT_CHROMIUM_EXECUTABLE` at an existing
Chromium binary. Set `PLAYWRIGHT_BASE_URL` to test against an already running server.

## Architectural lint rules

`eslint.config.mjs` enforces the conventions that can be checked mechanically:

| Rule                                       | Effect                                                                                                                                                                                             |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `grocy/require-server-only`                | Every module under `src/server/**` (tests excepted) starts with `import "server-only";` (autofixable)                                                                                              |
| `grocy/no-server-import-in-client`         | Files with `"use client"`, and everything in `src/lib/**`, `src/client/**`, `src/i18n/**`, may not import `@/server/**` or `server-only`. `import type` is fine                                    |
| `@typescript-eslint/no-restricted-imports` | `mongoose`, `mongodb` and `@/server/db/models/*` only inside `src/server/{db,readmodels,hooks}/**`, `tests/**`, `scripts/**`; rejected libraries (moment, next-auth, i18next, prisma, ...) nowhere |
| `no-restricted-syntax` (server)            | No `new Date()` / `Date.now()` outside `src/server/clock*` (use `clock`), no `console.*` (use `@/server/log`)                                                                                      |
| `import/no-default-export`                 | Named exports only, except Next.js special files and config files                                                                                                                                  |
| `no-console`                               | Only `console.warn` / `console.error` outside server code and scripts                                                                                                                              |

## Layout

See [`architecture/directory-layout.md`](../migration-plan/architecture/directory-layout.md). Each
path has exactly one owning work package. shadcn/ui components are added with
`pnpm dlx shadcn add <name>` and never edited by hand.
