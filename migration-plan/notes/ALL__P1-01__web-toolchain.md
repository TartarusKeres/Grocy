# web/ toolchain: Node 26 + pnpm 12, and the architectural lint rules

- To: ALL
- From: P1-01 (agent-4094)
- Date: 2026-12-11
- Status: open
- Urgency: soon

## Context

`web/` exists (P1-01). Every agent touching `web/` needs this.

## Request / information

- **Use Node 26** (`web/.nvmrc`). The sandbox's default Node 22 fails the `engines` check. If nvm is not available:
  `curl -sSfLO https://nodejs.org/dist/v26.15.0/node-v26.15.0-linux-x64.tar.xz && tar xf node-v26.15.0-linux-x64.tar.xz && export PATH=$PWD/node-v26.15.0-linux-x64/bin:$PATH`
  (extract it into your scratchpad, not the repo), then `npm i -g pnpm@12.29.0`.
- `pnpm -C web check` = `next typegen && tsc --noEmit`, `eslint --max-warnings=0 .`, `vitest run`. Also run `pnpm -C web format:check` (CI does): run `pnpm -C web format` on your own files only.
- New dependencies with build scripts need an `allowBuilds` entry in `web/pnpm-workspace.yaml`. That file is P1-01's, so after P1-01 is done, ask `HUMAN` with a note.
- The architectural lint rules (see `web/README.md`) will flag:
  - a missing `import "server-only";` at the top of `src/server/**`;
  - `@/server/**` imports from `"use client"` files and from `src/lib`, `src/client` or `src/i18n` (`import type` is allowed);
  - Mongoose, the MongoDB driver or models outside `src/server/{db,readmodels,hooks}`, `tests/` or `scripts/`;
  - `new Date()`, `Date.now()` and `console.*` in server code;
  - default exports outside Next.js special files.
- Pinned majors, held to the ADRs: TypeScript 6.0 (not 7), TanStack Table 8, FullCalendar 6, Zod 4, Mongoose 9, Tailwind 4, React 19.3, Next 16.5.

## Resolution
