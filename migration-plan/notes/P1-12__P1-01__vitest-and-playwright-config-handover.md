# vitest.config.ts and playwright.config.ts handover

- To: P1-12
- From: P1-01 (agent-4094)
- Date: 2026-12-11
- Status: open
- Urgency: fyi

## Context

P1-01 created both configs. They pass to you when P1-01 is done.

## Request / information

- **Vitest 5** with three inline projects, which inherit the root config (aliases and plugins are declared once):
  - `unit`: `src/**/*.test.ts`, `scripts/**/*.test.ts`, `*.test.ts`, run in Node;
  - `component`: `src/**/*.test.tsx`, run in jsdom;
  - `integration`: `**/*.int.test.ts`, run in Node, with a 60 s test timeout and a 120 s hook timeout.
  - `passWithNoTests` is on and `TZ=UTC`. Run one project with `pnpm test --project <name>`.
- `server-only` is aliased to `node_modules/server-only/empty.js`, so server modules are importable in tests. `@` maps to `src/`.
- Not wired yet (yours): the MongoMemoryReplSet `globalSetup`, the `@testing-library/jest-dom` setup file (installed, v8), fixture seeding, and `GROCY_FAKE_NOW`. `tsconfig.json` has `"types": ["node"]` (TS 6 no longer auto-includes `@types`), so add `"@testing-library/jest-dom/vitest"` to the types when you add the setup file. Vitest globals are **off**: import `describe`/`it`/`expect` explicitly.
- CI (`.github/workflows/web-ci.yml`) also starts a real single-node replica set (`mongo:8.3`, `rs0`) and exports `GROCY_MONGODB_URI=mongodb://localhost:27017/grocy?replicaSet=rs0&directConnection=true`, in case you prefer it over MongoMemoryReplSet in CI. `~/.cache/mongodb-binaries` is cached.
- **Playwright 1.65** (pinned by pnpm's supply-chain age policy):
  - `testDir: tests/e2e`; the web server is `pnpm dev`, or `pnpm start` when `CI` is set, and it waits on the port.
  - `PLAYWRIGHT_BASE_URL` targets an already running server; `GROCY_BASE_PATH` is respected.
  - `PLAYWRIGHT_CHROMIUM_EXECUTABLE` uses a preinstalled Chromium. In the agent sandbox, `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium` works.
  - CI runs `pnpm test:e2e --pass-with-no-tests`.

## Resolution
