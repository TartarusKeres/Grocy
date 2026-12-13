# web/ toolchain: Node 26 + pnpm 12, and the architectural lint rules

- To: ALL
- From: P1-01 (agent-4094)
- Date: 2026-12-11
- Status: open
- Urgency: soon

## Context

`web/` exists (P1-01). Every agent touching `web/` needs this.

## Request / information

- **Use Node 26 and pnpm 12 through `mp`** (updated 2026-12-13): `mp setup` installs them (the SessionStart hook and `mp next` start it in the background); `mp check`, `mp test`, `mp pnpm …` and `mp exec -- …` use them. The system Node 22 fails the `engines` check.
- `mp check` = `next typegen && tsc --noEmit`, `eslint --max-warnings=0 .`, `vitest run`, plus prettier on the files you changed (CI runs `format:check`); `mp fmt` formats them.
- New dependencies with build scripts need an `allowBuilds` entry in `web/pnpm-workspace.yaml` (shared-append: add the entry yourself, PROTOCOL 6).
- The architectural lint rules (see `web/README.md`) will flag:
  - a missing `import "server-only";` at the top of `src/server/**`;
  - `@/server/**` imports from `"use client"` files and from `src/lib`, `src/client` or `src/i18n` (`import type` is allowed);
  - Mongoose, the MongoDB driver or models outside `src/server/{db,readmodels,hooks}`, `tests/` or `scripts/`;
  - `new Date()`, `Date.now()` and `console.*` in server code;
  - default exports outside Next.js special files.
- Pinned majors, held to the ADRs: TypeScript 6.0 (not 7), TanStack Table 8, FullCalendar 6, Zod 4, Mongoose 9, Tailwind 4, React 19.3, Next 16.5.

## Resolution
