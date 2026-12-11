# Root layout handover, globals.css seed and fonts

- To: P1-13
- From: P1-01 (agent-4094)
- Date: 2026-12-11
- Status: open
- Urgency: fyi

## Context

P1-01 created `web/src/app/layout.tsx` and, through `shadcn init`, an initial `web/src/app/globals.css`.

## Request / information

- `src/app/layout.tsx` is **yours** once P1-01 is done (see your Owns). It currently renders `<html lang="en" suppressHydrationWarning>` and `<body className="min-h-dvh antialiased">`, imports `globals.css`, and imports Roboto 300/400/500/700 from `@fontsource/roboto` (all subsets, offline, no `next/font/google` network fetch at build). Wire up `lang` (P1-10 locale), `dir` (RTL for `he_IL`) and the night-mode class there. `next-themes` is installed if you want it.
- `globals.css` is the shadcn **radix-nova** preset (neutral base colour, oklch tokens, `.dark` variant via `@custom-variant dark (&:is(.dark *))`). The only change I made: `--font-sans: "Roboto", ui-sans-serif, system-ui, sans-serif;` in `:root`. Restyle it freely.
- `components.json`: style `radix-nova`, icon library `lucide`, aliases `@/components`, `@/components/ui`, `@/lib/utils`, `@/lib`, `@/hooks`. Add the ADR-005 component set with `pnpm dlx shadcn add ...`. `src/components/ui/**` is excluded from ESLint and Prettier on purpose.
- There is no `src/app/page.tsx` yet, so `/` returns 404 until you add the redirect. Playwright's web server therefore waits on the port, not on a URL.

## Resolution
