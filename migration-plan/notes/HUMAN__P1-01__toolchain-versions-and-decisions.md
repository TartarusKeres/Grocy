# P1-01: toolchain versions, peer-dependency warnings and two decisions to confirm

- To: HUMAN
- From: P1-01 (agent-4094)
- Date: 2026-12-11
- Status: decided
- Urgency: soon

## Context

P1-01 scaffolded `web/` with the latest stable releases on 2026-12-11. Some choices differ from "latest" or from the plan's wording. None needs an ADR, but please confirm or overrule them.

## Request / information

1. **Node 26 LTS ("Lithium")**: pinned in `.nvmrc` (`26`) and `engines` (`>=26 <27`). The sandbox image ships Node 22, so agents must use Node 26 (nvm, or the official tarball). Native modules (`better-sqlite3`, `sharp`, `@node-rs/argon2`) load fine on 26.
2. **pnpm 12.29.0**, pinned via `packageManager`. Node 26 no longer bundles corepack: install it with `npm i -g pnpm@12.29.0` or `pnpm/action-setup` (CI). Native build scripts are approved in `web/pnpm-workspace.yaml` (`allowBuilds`). Swagger UI's telemetry (`@scarf/scarf`) and tree-sitter builds are denied.
3. **TypeScript 6.0.3, not 7.0.** typescript-eslint 8.75 (also used by eslint-config-next) supports only `<6.1`. Upgrade once typescript-eslint supports TS 7.
4. **Major versions held back to match ADR-005:** `@tanstack/react-table` 8.21.3 (9.x exists) and FullCalendar 6.1.22 (`@fullcalendar/react` 7.x exists). Raise them only through an ADR change.
5. **Known peer-dependency warnings (harmless today):**
   - `eslint` 10 vs. `eslint-plugin-react`, `eslint-plugin-import` and `jsx-a11y` (peer `^9`), all pulled in by `eslint-config-next` 16.5.1. create-next-app itself installs ESLint 10, and lint runs cleanly.
   - `swagger-ui-react` → `react-debounce-input` and `react-inspector` declare React ≤ 18. This is a P5-01 risk: check the API docs page at runtime.
   - `openapi-typescript` 7.13 declares peer TypeScript `^5`. This is a P1-11 risk: check the generator under TS 6.
6. **shadcn init added two runtime deps:** `shadcn` (provides `shadcn/tailwind.css`) and `cn` (shadcn's compiled `clsx` + `tailwind-merge` replacement, used by `src/lib/utils.ts`). `clsx` and `tailwind-merge` stay installed for compatibility.
7. **Decision to confirm: Cache Components stay OFF.** The Next.js 16.5 template enables `cacheComponents` and `partialPrefetching`. I left them off (the framework default): with Cache Components on, every request-dependent read (cookies, the AsyncLocalStorage request context, MongoDB) needs explicit `Suspense`/`"use cache"` handling, which would ripple through every Phase 5 page. If you want them on, it needs an ADR before P1-13/Phase 5 start.
8. **Decision to confirm: Tailwind via PostCSS.** The plan names `postcss.config.mjs` + `@tailwindcss/postcss`, so I used that. The Next.js 16.5 docs now recommend the `@tailwindcss/turbopack` loader. PostCSS still works with Turbopack, webpack and Vitest.
9. **Ownership.** I added the scaffold files the P1-01 tasks necessarily create to P1-01's Owns (`.nvmrc`, `pnpm-workspace.yaml`, `.prettierignore`, `AGENTS.md`, `src/lib/utils.ts`, and an *initial* `globals.css`, which P1-13 owns). I also handed the root `src/app/layout.tsx` over to P1-13, because `lang`, `dir` and the night-mode class must sit on `<html>` (commit `plan: P1-01 owns its scaffold files; hand root layout.tsx over to P1-13`). Please confirm.
10. **`next start` with `output: "standalone"`** prints a warning but works. CI and Playwright use it. The production image (P7-03) should run `node .next/standalone/server.js` with `.next/static` and `public/` copied in.
11. **CI**: I could not verify `.github/workflows/web-ci.yml` on GitHub from this session. Action majors were checked by tag: checkout v7, setup-node v7, pnpm/action-setup v6, cache v6, upload-artifact v7, and the `mongo:8.3` image. Please watch the first run.
12. **Proposal: make `web/pnpm-workspace.yaml` shared-append** (PROTOCOL section 6, like `package.json`). pnpm 12 refuses to install a dependency with build scripts until it is listed in `allowBuilds`, so any WP that adds such a dependency has to edit this file. Suggested rule: *append `allowBuilds` entries only; on conflict, keep both sides*.

## Resolution

2026-12-13 (plan update, decide-and-log): all defaults stand: Node 26 + pnpm 12.29.0 (now installed by `mp setup`), TypeScript 6.0, held majors, Cache Components off, Tailwind via PostCSS, the ownership changes in item 9, `node .next/standalone/server.js` for P7-03. Item 12 adopted: `allowBuilds` entries in `web/pnpm-workspace.yaml` are shared-append (PROTOCOL 6). Item 11 (first CI run) is for the human to glance at.
