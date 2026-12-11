# Grocy → Next.js + TypeScript migration plan

This directory is the plan, the task board and the shared memory for moving Grocy from PHP (Slim 4, Blade, LessQL/SQLite, jQuery) to a **Next.js + TypeScript** web app on **MongoDB/Mongoose**. Several AI agents work through it in parallel, in small work packages (WPs). Each WP owns its files exclusively, so no two agents ever do the same work or edit the same file.

> **New here?** If you are an agent, read [AGENT_PROMPT.md](AGENT_PROMPT.md), then [PROTOCOL.md](PROTOCOL.md). If you are the human orchestrator, read the "For the human" section below.

## Project settings

The human may change these. Agents must follow the current values.

| Setting | Value | Meaning |
|---|---|---|
| Integration branch | `nextjs-migration` | Holds the plan, the status board and all merged work. Create it from the commit that adds this directory. |
| Merge mode | `direct` | `direct`: an agent merges its own WP branch into the integration branch once all checks pass. `pr`: the agent opens a PR, sets status `review`, and the human merges. |
| WP branch pattern | `wp/<WP-ID>-<short-slug>` | One branch per WP, cut from the integration branch. |
| Max WPs per agent at once | 1 | An agent holds at most one `in-progress` WP. |
| Stale claim after | 24 h without a STATUS update | Only the human may reassign a stale claim. |

## Fixed decisions (summary)

| Topic | Decision | ADR |
|---|---|---|
| Stack | Next.js (App Router, latest stable), React, TypeScript strict, pnpm, Node LTS, Vitest, Playwright | [ADR-001](decisions/ADR-001-target-stack.md) |
| Database | MongoDB (single-node replica set) + Mongoose. Collections mirror the legacy tables 1:1, with integer ids | [ADR-002](decisions/ADR-002-mongodb-mongoose.md) |
| API | `/api/*` stays fully compatible with `grocy.openapi.json` and the legacy behaviour. Golden-file contract tests run against the PHP app | [ADR-003](decisions/ADR-003-api-compatibility.md) |
| SQL logic | 45 views become TypeScript *read models*; 58 triggers become TypeScript *hooks*, one file each | [ADR-004](decisions/ADR-004-views-and-triggers.md) |
| UI | Tailwind CSS + shadcn/ui, TanStack Table/Query, react-hook-form + zod, FullCalendar | [ADR-005](decisions/ADR-005-ui-stack.md) |
| Repo layout | New app in `web/` next to the PHP code; the PHP code is removed at cutover | [ADR-006](decisions/ADR-006-repo-layout-and-coexistence.md) |
| Auth | Custom and compatible: same session cookies, API keys and password hashes; reverse-proxy and LDAP auth | [ADR-007](decisions/ADR-007-authentication.md) |
| i18n | Keep the gettext `.po` catalogues and the Transifex workflow | [ADR-008](decisions/ADR-008-localization.md) |
| Config | Same setting names, defaults and override precedence as `config-dist.php` | [ADR-009](decisions/ADR-009-configuration.md) |
| Data flow | Server Components read through services. The client writes through the public `/api` | [ADR-010](decisions/ADR-010-read-write-paths.md) |
| Scope | Full feature parity for v1 | — |

## Map of this directory

| Path | What it is | Who edits it |
|---|---|---|
| [README.md](README.md) | This index, project settings, phase overview | human |
| [AGENT_PROMPT.md](AGENT_PROMPT.md) | Prompt to paste into each new agent session | human |
| [PROTOCOL.md](PROTOCOL.md) | Rules for claiming, ownership, git, Definition of Done and plan changes | human |
| [STATUS.md](STATUS.md) | **Live board.** One row per WP: status, owner, branch, date | each agent, own row only |
| [phases/](phases/README.md) | One file per phase: goal, entry/exit criteria, WP list, dependency graph | rarely (plan changes) |
| [work-packages/](work-packages/README.md) | One file per WP: scope, owned paths, tasks, acceptance criteria, handoff notes, work log | the WP owner only |
| [decisions/](decisions/README.md) | Architecture Decision Records (ADRs) | new ADRs: anyone. Accepting one: human |
| [architecture/](architecture/overview.md) | Target architecture, directory layout and ownership map, conventions, data model, UI guidelines | corrections via PROTOCOL section 8 |
| [reference/](reference/README.md) | Generated inventories of the legacy app: tables, views, triggers, API, UI routes, services, settings, plus the full legacy schema | corrections via PROTOCOL section 8 |
| [notes/](notes/README.md) | Messages between WPs and to the human, one file per message | anyone (create); the recipient resolves |
| [reports/](reports/README.md) | Verification reports written in Phase 8 | owning Phase 8 WP |

## Phases at a glance

Phases group work logically, but they are not strict barriers. Only the dependencies between WPs decide when a WP can start. See [phases/README.md](phases/README.md) for the dependency graph and the critical path.

| # | Phase | WPs | Can start when |
|---|---|---|---|
| 0 | [Legacy oracle](phases/phase-0-legacy-oracle.md): a runnable, deterministic PHP app, fixtures and a contract harness | 4 | immediately |
| 1 | [Foundation](phases/phase-1-foundation.md): scaffold, contracts and stubs, DB layer, models, API framework, auth, i18n, tests, shell | 13 + GATE-1 | immediately (P1-01) |
| 2 | [Domain core](phases/phase-2-domain-core.md): read models, hooks and services per domain | 21 | GATE-1 + foundation |
| 3 | [REST API](phases/phase-3-rest-api.md): 89 operations, verified against PHP golden files | 13 | per domain |
| 4 | [Shared UI](phases/phase-4-shared-ui.md): data table, forms, pickers, cards, templates | 12 | after the shell |
| 5 | [UI pages](phases/phase-5-ui-pages.md): 84 legacy routes | 20 | per domain |
| 6 | [Cross-cutting](phases/phase-6-cross-cutting.md): runtime behaviours, LDAP, demo mode | 3 | per WP |
| 7 | [Data migration & ops](phases/phase-7-data-migration-ops.md): importer, config conversion, Docker, docs | 4 | per WP |
| 8 | [Verification & cutover](phases/phase-8-verification-cutover.md): parity reports, GATE-2, PHP removal | 6 + GATE-2 | at the end |

Total: **98 rows** (96 agent WPs + 2 human gates). Up to about 10 agents can work in parallel during Phases 2–5.

## Legacy facts that shape the plan

- About 11.7k lines of PHP. The heaviest file is `services/StockService.php` (1.9k lines).
- **Much of the business logic lives in SQLite**: 45 views (some recursive; `quantity_unit_conversions_resolved` alone is about 215 lines) and 58 triggers (cascades, integrity rules, cache maintenance). Moving to MongoDB means porting all of it. Phase 2 does that, and the fixture snapshots verify it.
- 89 API operations are used by third-party clients (Home Assistant, mobile apps, Barcode Buddy). They must keep working, so the contract tests compare against the real PHP app.
- 76 Blade views and about 18k lines of jQuery, DataTables and FullCalendar make up the frontend.
- The UI is translated into 33 locales through gettext `.po` files, managed in Transifex.
- The legacy app has no test suite. The oracle (Phase 0) stands in for one.

## For the human

1. Create the integration branch (`nextjs-migration`) from the commit that adds this directory, and push it.
2. Start agents with [AGENT_PROMPT.md](AGENT_PROMPT.md). Each agent claims one WP from [STATUS.md](STATUS.md).
   - At the start, P0-01 and P1-01 can run in parallel.
   - After P1-02, foundation work fans out to about 6 agents.
3. Your duties:
   - Review and approve **GATE-1**, the frozen contracts, before Phase 2 fans out.
   - Approve **GATE-2** before cutover.
   - Answer `notes/HUMAN__*.md` files.
   - Reassign stale claims.
   - Accept or reject Proposed ADRs.
4. Each session, read the `Updated` column in STATUS.md and the `notes/` directory to see progress.

## Plan maintenance

The plan is meant to change as work moves forward. How it changes is defined in [PROTOCOL.md](PROTOCOL.md) section 8: splitting WPs, adding discovered work, `FIX-NNN` packages, correcting the inventories and proposing ADRs. The plan's history is the git history of `migration-plan/`; plan-only commits use the prefix `plan:`.
