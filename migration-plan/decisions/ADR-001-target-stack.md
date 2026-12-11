# ADR-001: Target stack

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: all

## Context

Grocy is a PHP 8.5 app: Slim 4, PHP-DI, Blade, LessQL/PDO SQLite, and a jQuery/Bootstrap 4 frontend. It must become a Next.js + TypeScript web app with full feature parity.

## Decision

- **Framework:** Next.js, latest stable at the time P1-01 runs (≥ 16), App Router, `src/` directory, `output: "standalone"`.
- **Runtime:** Node.js only (no Edge runtime), current LTS, pinned in `engines` and `.nvmrc`.
- **Language:** TypeScript with `strict` and `noUncheckedIndexedAccess`.
- **Package manager:** pnpm. The app lives in `web/` (ADR-006).
- **Server logic:** plain TypeScript modules under `src/server/**`, marked with `import "server-only"`.
- **Public REST API:** Next.js route handlers under `src/app/api/**`. Each route file is a thin adapter over services, built with the shared `apiRoute()` wrapper (P1-08).
- **Request context:** `AsyncLocalStorage` holds the current user, locale, DB session and clock. It replaces the legacy `define('GROCY_USER_ID', …)` constants.
- **Quality:** ESLint (flat config) with architectural import rules, Prettier, Vitest (unit and integration with MongoMemoryReplSet), Playwright (E2E), GitHub Actions CI.
- **Library choices:** [reference/dependencies.md](../reference/dependencies.md) lists every library and what it replaces. P1-01 pre-installs all of them.

## Consequences

- One deployable unit: Next.js serves the pages and `/api`.
- Native modules (sharp, argon2, better-sqlite3) need `serverExternalPackages` and must be handled in the Docker build (P7-03).
- There is no PHP at runtime after cutover. Legacy PHP barcode plugins must be rewritten in JavaScript (P2-17).

## Alternatives considered

- **Separate API server (NestJS or Fastify) plus a Next.js frontend:** two deployables and more moving parts, with no gain for a self-hosted app.
- **tRPC for the API:** would not preserve the legacy REST contract. It could only be internal, and ADR-010 already covers internal reads.
